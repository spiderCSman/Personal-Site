-- Adds the to-do list to a project that already ran schema.sql. Same rules as the "to-do list"
-- section there. Run once in Supabase > SQL Editor. Safe to re-run; it changes no existing data.
begin;

alter table public.app_access drop constraint if exists app_access_app_check;
alter table public.app_access add constraint app_access_app_check
  check (app in ('tracker','timesheet','minecraft','todo','ping','admin','demo'));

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

revoke all on public.todos from anon, authenticated;
grant select, insert, update, delete on public.todos to authenticated;
grant all on public.todos to service_role;

-- Everyone who can open the timesheet also gets the to-do list.
insert into public.app_access (user_id, app)
  select user_id, 'todo' from public.app_access where app = 'timesheet'
  on conflict do nothing;

commit;
