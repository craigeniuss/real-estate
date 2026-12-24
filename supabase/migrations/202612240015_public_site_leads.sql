-- Public website leads and public homepage agent/stats.
-- Run after 202612240014_recruiting.sql.
-- Paste into the Supabase SQL editor and run it.
-- Listing inquiry capture keeps submit_property_lead from
-- 202612240012_contact_crm_fields.sql so new listing leads stay typed Lead
-- with source Website. Recruiting applications keep submit_recruiting_interest
-- from 202612240014_recruiting.sql and still create Recruiting Prospect contacts.

create or replace function public.public_site_owner_id()
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  owner_id uuid;
begin
  select profiles.id
    into owner_id
  from public.profiles
  where lower(trim(coalesce(profiles.name, ''))) = 'craig collette'
  order by profiles.updated_at desc
  limit 1;

  if owner_id is not null then
    return owner_id;
  end if;

  select properties.user_id
    into owner_id
  from public.properties
  where properties.public_visible = true
    and properties.archived_at is null
  order by properties.updated_at desc
  limit 1;

  if owner_id is not null then
    return owner_id;
  end if;

  select profiles.id
    into owner_id
  from public.profiles
  order by profiles.created_at asc
  limit 1;

  return owner_id;
end;
$$;

revoke all on function public.public_site_owner_id() from public;
grant execute on function public.public_site_owner_id() to anon, authenticated;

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
      'logo_url', agent_row.logo_url
    ),
    'homes_sold', homes_sold,
    'sales_volume', sales_volume
  );
end;
$$;

revoke all on function public.get_public_site() from public;
grant execute on function public.get_public_site() to anon, authenticated;

create or replace function public.submit_website_lead(
  p_intent text,
  p_name text,
  p_phone text,
  p_email text,
  p_message text,
  p_detail text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_id uuid;
  existing public.contacts%rowtype;
  desired_status text;
  next_status text;
  v_contact_id uuid;
  phone_digits text;
  email_norm text;
  note_body text;
  intent_label text;
  detail_text text;
  next_types text[];
begin
  if p_intent not in ('listing_alerts', 'home_value') then
    raise exception 'Choose listing alerts or a home value request.';
  end if;

  if length(trim(coalesce(p_name, ''))) = 0 then
    raise exception 'Name is required.';
  end if;

  phone_digits := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  email_norm := lower(trim(coalesce(p_email, '')));
  detail_text := trim(coalesce(p_detail, ''));

  if p_intent = 'listing_alerts' and email_norm = '' then
    raise exception 'Enter an email so listing alerts can be sent.';
  end if;

  if length(phone_digits) < 7 and email_norm = '' then
    raise exception 'Enter a phone number or an email.';
  end if;

  if p_intent = 'home_value' and length(detail_text) = 0 then
    raise exception 'Enter the property address.';
  end if;

  owner_id := public.public_site_owner_id();
  if owner_id is null then
    raise exception 'The public site is not ready to receive inquiries yet.';
  end if;

  if p_intent = 'listing_alerts' then
    desired_status := 'A';
    intent_label := 'Listing alerts request';
  else
    desired_status := 'A';
    intent_label := 'Home value request';
  end if;

  select *
    into existing
  from public.contacts
  where user_id = owner_id
    and (
      (phone_digits <> '' and (
        regexp_replace(coalesce(phone, ''), '\D', '', 'g') = phone_digits
        or regexp_replace(coalesce(phone_2, ''), '\D', '', 'g') = phone_digits
      ))
      or (email_norm <> '' and (
        lower(coalesce(email, '')) = email_norm
        or lower(coalesce(email_2, '')) = email_norm
      ))
    )
  order by updated_at desc
  limit 1;

  if found then
    v_contact_id := existing.id;
    if public.status_rank(existing.status) > public.status_rank(desired_status) then
      next_status := existing.status;
    else
      next_status := desired_status;
    end if;

    next_types := coalesce(existing.types, '{}');
    if not ('Lead' = any (next_types)) then
      next_types := array_append(next_types, 'Lead');
    end if;

    update public.contacts
    set
      name = coalesce(nullif(trim(p_name), ''), existing.name),
      phone = coalesce(nullif(trim(p_phone), ''), existing.phone),
      email = coalesce(nullif(email_norm, ''), existing.email),
      status = next_status,
      types = next_types,
      source = coalesce(nullif(trim(existing.source), ''), 'Website'),
      last_touch = current_date,
      follow_up_date = coalesce(existing.follow_up_date, current_date),
      archived_at = null,
      updated_at = now()
    where id = v_contact_id;
  else
    next_status := desired_status;
    insert into public.contacts (
      user_id, name, status, last_touch, follow_up_date, phone, email, types, source
    ) values (
      owner_id,
      trim(p_name),
      next_status,
      current_date,
      current_date,
      nullif(trim(p_phone), ''),
      nullif(email_norm, ''),
      array['Lead']::text[],
      'Website'
    )
    returning id into v_contact_id;
  end if;

  if to_regclass('public.contact_tags') is not null then
    insert into public.contact_tags (contact_id, user_id, name)
    select v_contact_id, owner_id, 'Lead'
    where not exists (
      select 1
      from public.contact_tags
      where contact_id = v_contact_id
        and lower(name) = 'lead'
    );
  end if;

  note_body := intent_label || E'\n'
    || 'Source: Website' || E'\n'
    || 'Name: ' || trim(p_name) || E'\n'
    || 'Phone: ' || coalesce(nullif(trim(p_phone), ''), '—') || E'\n'
    || 'Email: ' || coalesce(nullif(email_norm, ''), '—') || E'\n'
    || case
      when p_intent = 'listing_alerts' then 'Search notes: '
      else 'Property address: '
    end
    || coalesce(nullif(detail_text, ''), '—') || E'\n'
    || coalesce(nullif(trim(p_message), ''), 'No message.');

  insert into public.contact_notes (contact_id, user_id, body)
  values (v_contact_id, owner_id, note_body);

  insert into public.notifications (user_id, kind, title, body, href)
  values (
    owner_id,
    'lead',
    intent_label,
    trim(p_name) || ' · Website · ' || coalesce(nullif(trim(p_phone), ''), nullif(email_norm, ''), 'No contact method'),
    '/contacts/' || v_contact_id::text
  );

  return jsonb_build_object(
    'contact_id', v_contact_id,
    'status', next_status,
    'source', 'Website',
    'created', existing.id is null
  );
end;
$$;

revoke all on function public.submit_website_lead(text, text, text, text, text, text) from public;
grant execute on function public.submit_website_lead(text, text, text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
