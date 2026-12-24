-- Grokbot account connection, contacts read path, and public listing fields.
-- Run after 202612230004_finishing.sql.

alter table public.properties
  add column if not exists property_type text,
  add column if not exists year_built integer,
  add column if not exists lot_size text,
  add column if not exists garage_spaces numeric,
  add column if not exists hoa_fee numeric,
  add column if not exists top_selling_features text,
  add column if not exists remarks text;

create table if not exists public.grokbot_connections (
  user_id uuid primary key references auth.users (id) on delete cascade,
  key_prefix text not null,
  key_hash text not null unique,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

create index if not exists grokbot_connections_key_hash_idx
  on public.grokbot_connections (key_hash);

alter table public.grokbot_connections enable row level security;

drop policy if exists "grokbot connection owner" on public.grokbot_connections;
create policy "grokbot connection owner"
on public.grokbot_connections
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- Contacts stay closed to anonymous table reads. A valid Grokbot key
-- returns only that account's contacts.
create or replace function public.grokbot_contacts_for_key(p_api_key text)
returns setof public.contacts
language plpgsql
security definer
set search_path = public
as $$
declare
  hashed text;
  owner uuid;
begin
  if length(trim(coalesce(p_api_key, ''))) < 16 then
    return;
  end if;

  hashed := encode(digest(trim(p_api_key), 'sha256'), 'hex');

  select user_id
    into owner
  from public.grokbot_connections
  where key_hash = hashed
    and revoked_at is null;

  if owner is null then
    return;
  end if;

  update public.grokbot_connections
  set last_used_at = now()
  where user_id = owner;

  return query
  select *
  from public.contacts
  where user_id = owner
  order by name;
end;
$$;

revoke all on function public.grokbot_contacts_for_key(text) from public;
grant execute on function public.grokbot_contacts_for_key(text) to anon, authenticated;

create or replace function public.grokbot_connection_for_key(p_api_key text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  hashed text;
  owner uuid;
begin
  if length(trim(coalesce(p_api_key, ''))) < 16 then
    return null;
  end if;

  hashed := encode(digest(trim(p_api_key), 'sha256'), 'hex');

  select user_id
    into owner
  from public.grokbot_connections
  where key_hash = hashed
    and revoked_at is null;

  return owner;
end;
$$;

revoke all on function public.grokbot_connection_for_key(text) from public;
grant execute on function public.grokbot_connection_for_key(text) to anon, authenticated;
