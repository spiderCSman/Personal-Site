-- carterlavigne.dev side apps: job tracker (demo) and timesheet.
-- Run once in Supabase > SQL Editor. Safe to re-run.
--
-- Security model: the browser talks to Supabase directly with the public anon key,
-- so every table is locked with row-level security. A signed-in user can only ever
-- reach rows whose user_id is their own auth.uid(). Signed-out visitors reach nothing.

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
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "read own board" on public.tracker_boards;
create policy "read own board" on public.tracker_boards
  for select to authenticated using ((select auth.uid()) = user_id);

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
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "add own entries" on public.time_entries;
create policy "add own entries" on public.time_entries
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "edit own entries" on public.time_entries;
create policy "edit own entries" on public.time_entries
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "delete own entries" on public.time_entries;
create policy "delete own entries" on public.time_entries
  for delete to authenticated using ((select auth.uid()) = user_id);
