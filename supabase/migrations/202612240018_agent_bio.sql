-- Public-site agent bio copy on the existing profiles row.
-- Run after 202612240017_transactions.sql.
-- Photo, name, phone, email, brokerage, and logo stay on profiles.
-- Homes sold and sales volume stay computed from sold listings.

alter table public.profiles
  add column if not exists bio text;

alter table public.profiles
  add column if not exists bio_long text;

create or replace function public.get_public_site()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  owner_id uuid;
  agent_row public.profiles%rowtype;
  homes_sold integer := 0;
  sales_volume numeric := 0;
begin
  owner_id := public.public_site_owner_id();
  if owner_id is null then
    return jsonb_build_object(
      'agent', null,
      'homes_sold', 0,
      'sales_volume', 0
    );
  end if;

  select * into agent_row from public.profiles where id = owner_id;

  select
    count(*)::integer,
    coalesce(sum(price), 0)
    into homes_sold, sales_volume
  from public.properties
  where user_id = owner_id
    and stage = 'sold'
    and archived_at is null;

  return jsonb_build_object(
    'agent', jsonb_build_object(
      'name', agent_row.name,
      'phone', agent_row.phone,
      'email', agent_row.email,
      'brokerage', agent_row.brokerage,
      'photo_url', agent_row.photo_url,
      'logo_url', agent_row.logo_url,
      'bio', agent_row.bio,
      'bio_long', agent_row.bio_long
    ),
    'homes_sold', homes_sold,
    'sales_volume', sales_volume
  );
end;
$$;

revoke all on function public.get_public_site() from public;
grant execute on function public.get_public_site() to anon, authenticated;

notify pgrst, 'reload schema';
