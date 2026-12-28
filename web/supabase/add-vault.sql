-- Adds the encrypted tracker. Run once in Supabase > SQL Editor. Safe to re-run; it changes no existing data.
--
-- The tracker is encrypted before it is sent here. The database holds the locked data, the public key
-- that locks it, and the private key wrapped with a passphrase that is never sent to the server.
begin;

create table if not exists public.tracker_vault (
  user_id     uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  public_key  jsonb not null,
  wrapped_key jsonb not null,
  data        jsonb,
  updated_at  timestamptz
);
alter table public.tracker_vault enable row level security;

drop policy if exists "read own vault" on public.tracker_vault;
create policy "read own vault" on public.tracker_vault
  for select to authenticated using ((select auth.uid()) = user_id and public.has_app('tracker') and not public.has_app('demo'));

drop policy if exists "create own vault" on public.tracker_vault;
create policy "create own vault" on public.tracker_vault
  for insert to authenticated with check ((select auth.uid()) = user_id and public.has_app('tracker') and not public.has_app('demo'));

-- No update or delete policy on purpose: a signed-in browser can't swap the keys or wipe the data.

-- The daily job's key, stored only as a hash. No policies and no grants: no login can read this table.
create table if not exists public.tracker_writers (
  user_id    uuid primary key references public.tracker_vault (user_id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now()
);
alter table public.tracker_writers enable row level security;

revoke all on public.tracker_vault, public.tracker_writers from anon, authenticated;
grant select on public.tracker_vault to authenticated;
grant insert (public_key, wrapped_key) on public.tracker_vault to authenticated;
grant all on public.tracker_vault, public.tracker_writers to service_role;

-- Makes a new job key for the signed-in owner and returns it once. Any earlier key stops working.
create or replace function public.tracker_new_writer() returns text
  language plpgsql security definer set search_path = ''
  as $$
declare
  uid uuid := auth.uid();
  token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if uid is null or not exists (select 1 from public.app_access where user_id = uid and app = 'tracker')
     or exists (select 1 from public.app_access where user_id = uid and app = 'demo')
     or not exists (select 1 from public.tracker_vault where user_id = uid) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.tracker_writers (user_id, token_hash)
    values (uid, encode(sha256(convert_to(token, 'UTF8')), 'hex'))
    on conflict (user_id) do update set token_hash = excluded.token_hash, created_at = now();
  return token;
end $$;

-- The two things a job key can do: fetch the public key, and replace the locked data. It can't read the data.
create or replace function public.tracker_public_key(p_token text) returns jsonb
  language sql stable security definer set search_path = ''
  as $$
  select v.public_key from public.tracker_vault v join public.tracker_writers w using (user_id)
  where w.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
$$;

create or replace function public.tracker_push(p_token text, p_data jsonb) returns timestamptz
  language plpgsql security definer set search_path = ''
  as $$
declare
  at timestamptz;
begin
  -- Only the locked format is accepted, so readable data can't be saved here by mistake.
  if jsonb_typeof(p_data) is distinct from 'object' or not (p_data ?& array['v','key','iv','ct'])
     or (p_data - array['v','key','iv','ct']) <> '{}'::jsonb
     or (p_data ->> 'ct') !~ '^[A-Za-z0-9+/]+=*$' or octet_length(p_data::text) > 5000000 then
    raise exception 'not an encrypted tracker' using errcode = '22023';
  end if;
  update public.tracker_vault v set data = p_data, updated_at = now()
    from public.tracker_writers w
    where w.user_id = v.user_id and w.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    returning v.updated_at into at;
  if at is null then raise exception 'not allowed' using errcode = '42501'; end if;
  return at;
end $$;

revoke execute on function public.tracker_new_writer(), public.tracker_public_key(text), public.tracker_push(text, jsonb) from public, anon, authenticated;
grant execute on function public.tracker_new_writer() to authenticated;
grant execute on function public.tracker_public_key(text), public.tracker_push(text, jsonb) to anon;

commit;
