-- carterlavigne.dev side apps: job tracker (demo), timesheet and to-do list.
-- Run once in Supabase > SQL Editor. Safe to re-run.
--
-- Security model: the browser talks to Supabase directly with the public anon key,
-- so every table is locked with row-level security. A signed-in user can only ever
-- reach rows whose user_id is their own auth.uid(). Signed-out visitors reach nothing.

-- ---------- who can open what ----------
-- One row per login per app. Two values are flags, not pages: 'admin' (may switch into demo
-- accounts) and 'demo' (the pages label the login as a demo account).
-- One row per login per app. Edited only from the Supabase dashboard or the seed script
-- (service role); the browser can read its own rows and nothing else.

create table if not exists public.app_access (
  user_id uuid not null references auth.users (id) on delete cascade,
  app     text not null check (app in ('tracker','timesheet','minecraft','todo','ping','admin','demo')),
  primary key (user_id, app)
);
-- Re-runs: bring an existing table's allowed values up to date.
alter table public.app_access drop constraint if exists app_access_app_check;
alter table public.app_access add constraint app_access_app_check
  check (app in ('tracker','timesheet','minecraft','todo','ping','admin','demo'));
alter table public.app_access enable row level security;

drop policy if exists "read own access" on public.app_access;
create policy "read own access" on public.app_access
  for select to authenticated using ((select auth.uid()) = user_id);

-- Used by every policy below, so removing an access row cuts off the data, not just the menu tile.
create or replace function public.has_app(app_name text) returns boolean
  language sql stable set search_path = ''
  as $$ select exists (select 1 from public.app_access a where a.user_id = (select auth.uid()) and a.app = app_name) $$;

-- ---------- job tracker ----------
-- Written by a server-side job (service role, bypasses RLS). The browser can only read.

create table if not exists public.applications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,
  company    text not null,
  role       text not null,
  details    text,
  status     text not null default '',
  type       text not null check (type in ('applied','interview','assessment','hold','rejected','hired','unsubmitted')),
  applied    date,
  group_name text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists applications_user_idx on public.applications (user_id, applied desc);

create table if not exists public.tracker_boards (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  title        text not null,
  blurb        text not null default '',
  updated_at   timestamptz not null default now(),
  checked_note text,
  watch        text,
  upcoming     jsonb not null default '[]',
  openings     jsonb not null default '[]',
  contacts     jsonb not null default '[]'
);

alter table public.applications   enable row level security;
alter table public.tracker_boards enable row level security;

drop policy if exists "read own applications" on public.applications;
create policy "read own applications" on public.applications
  for select to authenticated using ((select auth.uid()) = user_id and public.has_app('tracker'));

drop policy if exists "read own board" on public.tracker_boards;
create policy "read own board" on public.tracker_boards
  for select to authenticated using ((select auth.uid()) = user_id and public.has_app('tracker'));

-- No insert/update/delete policies on purpose: with RLS on, that means the browser cannot write.

-- ---------- timesheet ----------
-- Read and written from the browser, always scoped to the signed-in user.

create table if not exists public.time_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  work_date  date not null,
  job        text not null check (length(trim(job)) > 0),
  start_time time not null,
  end_time   time not null,
  break_min  integer not null default 0 check (break_min >= 0),
  notes      text,
  -- Worked hours are computed by the database so every client agrees on the total.
  hours      numeric(5,2) generated always as (
               round(((extract(epoch from (end_time - start_time)) / 60 - break_min) / 60)::numeric, 2)
             ) stored,
  created_at timestamptz not null default now(),
  check (end_time > start_time),
  check (extract(epoch from (end_time - start_time)) / 60 > break_min)
);
create index if not exists time_entries_user_idx on public.time_entries (user_id, work_date);

alter table public.time_entries enable row level security;

drop policy if exists "read own entries" on public.time_entries;
create policy "read own entries" on public.time_entries
  for select to authenticated using ((select auth.uid()) = user_id and public.has_app('timesheet'));

drop policy if exists "add own entries" on public.time_entries;
create policy "add own entries" on public.time_entries
  for insert to authenticated with check ((select auth.uid()) = user_id and public.has_app('timesheet'));

drop policy if exists "edit own entries" on public.time_entries;
create policy "edit own entries" on public.time_entries
  for update to authenticated using ((select auth.uid()) = user_id and public.has_app('timesheet')) with check ((select auth.uid()) = user_id and public.has_app('timesheet'));

drop policy if exists "delete own entries" on public.time_entries;
create policy "delete own entries" on public.time_entries
  for delete to authenticated using ((select auth.uid()) = user_id and public.has_app('timesheet'));

-- ---------- to-do list ----------
-- Read and written from the browser, always scoped to the signed-in user.

create table if not exists public.todos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text       text not null check (length(trim(text)) between 1 and 200),
  done       boolean not null default false,
  position   double precision not null default 0, -- sort order; fractions let one row move without renumbering the rest
  created_at timestamptz not null default now()
);
create index if not exists todos_user_idx on public.todos (user_id, position);

alter table public.todos enable row level security;

drop policy if exists "read own todos" on public.todos;
create policy "read own todos" on public.todos
  for select to authenticated using ((select auth.uid()) = user_id and public.has_app('todo'));

drop policy if exists "add own todos" on public.todos;
create policy "add own todos" on public.todos
  for insert to authenticated with check ((select auth.uid()) = user_id and public.has_app('todo'));

drop policy if exists "edit own todos" on public.todos;
create policy "edit own todos" on public.todos
  for update to authenticated using ((select auth.uid()) = user_id and public.has_app('todo')) with check ((select auth.uid()) = user_id and public.has_app('todo'));

drop policy if exists "delete own todos" on public.todos;
create policy "delete own todos" on public.todos
  for delete to authenticated using ((select auth.uid()) = user_id and public.has_app('todo'));

-- ---------- minecraft status ----------
-- The server address lives here, not in the site's code, so only allowed logins ever receive it.

create table if not exists public.minecraft_server (
  id   boolean primary key default true check (id), -- single row
  host text not null
);
alter table public.minecraft_server enable row level security;

drop policy if exists "read server if allowed" on public.minecraft_server;
create policy "read server if allowed" on public.minecraft_server
  for select to authenticated using (public.has_app('minecraft'));

-- ---------- demo account switcher ----------
-- Lets an admin login jump into a demo account from the menu. The demo passwords are kept here,
-- not in the site's code, and only a login with 'admin' access can read them. Demo accounts hold
-- sample data only; never put a real person's password in this table.

create table if not exists public.demo_logins (
  email    text primary key,
  label    text not null default '',
  password text not null
);
alter table public.demo_logins enable row level security;

drop policy if exists "admin reads demo logins" on public.demo_logins;
create policy "admin reads demo logins" on public.demo_logins
  for select to authenticated using (public.has_app('admin'));

-- ---------- table access ----------
-- Row-level security decides which rows; these grants decide which actions each role may try
-- at all. Written out here so the file does not depend on Supabase's project-level defaults.
-- Signed-out visitors (anon) get nothing. Signed-in users get only what the pages use.

revoke all on public.app_access, public.applications, public.tracker_boards,
              public.time_entries, public.todos, public.minecraft_server, public.demo_logins from anon, authenticated;

grant usage on schema public to authenticated, service_role;

grant select on public.app_access, public.applications, public.tracker_boards,
                public.minecraft_server, public.demo_logins to authenticated;
grant select, insert, update, delete on public.time_entries, public.todos to authenticated;

-- The seed script and server-side jobs (service role, never in the browser).
grant all on public.app_access, public.applications, public.tracker_boards,
             public.time_entries, public.todos, public.minecraft_server, public.demo_logins to service_role;

revoke execute on function public.has_app(text) from public, anon;
grant  execute on function public.has_app(text) to authenticated, service_role;
