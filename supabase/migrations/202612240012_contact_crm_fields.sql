-- Contact types, source, birthday, home anniversary, and A/B/C tier.
-- Run after 202612240011_email_lists.sql.
-- Keeps the existing contact_tags table from 202612240010_contact_tags.sql.

alter table public.contacts
  add column if not exists types text[] not null default '{}';

alter table public.contacts
  add column if not exists source text;

alter table public.contacts
  add column if not exists birthday date;

alter table public.contacts
  add column if not exists home_anniversary date;

alter table public.contacts
  add column if not exists tier text;

alter table public.contacts
  drop constraint if exists contacts_types_allowed;

alter table public.contacts
  add constraint contacts_types_allowed check (
    types <@ array[
      'Lead',
      'Active Buyer',
      'Active Seller',
      'Past Client',
      'SOI',
      'Recruiting Prospect',
      'Brokerage Agent'
    ]::text[]
  );

alter table public.contacts
  drop constraint if exists contacts_tier_allowed;

alter table public.contacts
  add constraint contacts_tier_allowed check (
    tier is null or tier in ('A', 'B', 'C')
  );

alter table public.contacts
  drop constraint if exists contacts_source_length;

alter table public.contacts
  add constraint contacts_source_length check (
    source is null or char_length(source) <= 80
  );

create index if not exists contacts_types_idx
  on public.contacts using gin (types);

create index if not exists contacts_birthday_idx
  on public.contacts (user_id, birthday);

create index if not exists contacts_home_anniversary_idx
  on public.contacts (user_id, home_anniversary);

create index if not exists contacts_source_idx
  on public.contacts (user_id, source);

update public.contacts
set types = array_append(types, 'SOI')
where status = 'SOI'
  and not ('SOI' = any (types));

update public.contacts
set types = array_append(types, 'Past Client')
where status = 'Past Clients'
  and not ('Past Client' = any (types));

create or replace function public.submit_property_lead(
  p_slug text,
  p_name text,
  p_phone text,
  p_email text,
  p_message text,
  p_intent text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  listing public.properties%rowtype;
  existing public.contacts%rowtype;
  desired_status text;
  next_status text;
  v_contact_id uuid;
  phone_digits text;
  email_norm text;
  note_body text;
  intent_label text;
  next_types text[];
begin
  if p_intent not in ('showing', 'info') then
    raise exception 'Choose a showing request or an information request.';
  end if;

  if length(trim(coalesce(p_name, ''))) = 0 then
    raise exception 'Name is required.';
  end if;

  phone_digits := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  email_norm := lower(trim(coalesce(p_email, '')));

  if length(phone_digits) < 7 and email_norm = '' then
    raise exception 'Enter a phone number or an email.';
  end if;

  select *
    into listing
  from public.properties
  where slug = p_slug
    and public_visible = true
    and archived_at is null;

  if not found then
    raise exception 'That listing is not available.';
  end if;

  desired_status := case when p_intent = 'showing' then 'Active Clients' else 'Not Right Now' end;
  intent_label := case when p_intent = 'showing' then 'Showing request' else 'Info request' end;

  select *
    into existing
  from public.contacts
  where user_id = listing.user_id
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
      listing.user_id,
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
    select v_contact_id, listing.user_id, 'Lead'
    where not exists (
      select 1
      from public.contact_tags
      where contact_id = v_contact_id
        and lower(name) = 'lead'
    );
  end if;

  note_body := intent_label || ' for ' || listing.address || E'\n'
    || 'Name: ' || trim(p_name) || E'\n'
    || 'Phone: ' || coalesce(nullif(trim(p_phone), ''), '—') || E'\n'
    || 'Email: ' || coalesce(nullif(email_norm, ''), '—') || E'\n'
    || coalesce(nullif(trim(p_message), ''), 'No message.');

  insert into public.contact_notes (contact_id, user_id, body)
  values (v_contact_id, listing.user_id, note_body);

  insert into public.notifications (user_id, kind, title, body, href)
  values (
    listing.user_id,
    'lead',
    intent_label || ' for ' || listing.address,
    trim(p_name) || ' · ' || coalesce(nullif(trim(p_phone), ''), nullif(email_norm, ''), 'No contact method'),
    '/contacts/' || v_contact_id::text
  );

  return jsonb_build_object(
    'contact_id', v_contact_id,
    'status', next_status,
    'created', existing.id is null
  );
end;
$$;

revoke all on function public.submit_property_lead(text, text, text, text, text, text) from public;
grant execute on function public.submit_property_lead(text, text, text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
