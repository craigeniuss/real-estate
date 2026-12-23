-- Public listing extras: agent photo, tour URL, and anonymous lead capture.
-- Run after 202612230002_contact_notes.sql.

alter table public.profiles
  add column if not exists photo_url text;

alter table public.properties
  add column if not exists tour_url text;

create or replace function public.status_rank(status text)
returns integer
language sql
immutable
as $$
  select case status
    when 'Active Clients' then 80
    when 'A' then 70
    when 'B' then 60
    when 'C' then 50
    when 'D' then 40
    when 'Past Clients' then 30
    when 'SOI' then 20
    when 'Not Right Now' then 10
    else 0
  end;
$$;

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
  contact_id uuid;
  phone_digits text;
  email_norm text;
  note_body text;
  intent_label text;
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
    and public_visible = true;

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
    contact_id := existing.id;
    if public.status_rank(existing.status) > public.status_rank(desired_status) then
      next_status := existing.status;
    else
      next_status := desired_status;
    end if;

    update public.contacts
    set
      name = coalesce(nullif(trim(p_name), ''), existing.name),
      phone = coalesce(nullif(trim(p_phone), ''), existing.phone),
      email = coalesce(nullif(email_norm, ''), existing.email),
      status = next_status,
      last_touch = current_date,
      updated_at = now()
    where id = contact_id;
  else
    next_status := desired_status;
    insert into public.contacts (
      user_id, name, status, last_touch, phone, email
    ) values (
      listing.user_id,
      trim(p_name),
      next_status,
      current_date,
      nullif(trim(p_phone), ''),
      nullif(email_norm, '')
    )
    returning id into contact_id;
  end if;

  note_body := intent_label || ' for ' || listing.address || E'\n'
    || 'Name: ' || trim(p_name) || E'\n'
    || 'Phone: ' || coalesce(nullif(trim(p_phone), ''), '—') || E'\n'
    || 'Email: ' || coalesce(nullif(email_norm, ''), '—') || E'\n'
    || coalesce(nullif(trim(p_message), ''), 'No message.');

  insert into public.contact_notes (contact_id, user_id, body)
  values (contact_id, listing.user_id, note_body);

  return jsonb_build_object(
    'contact_id', contact_id,
    'status', next_status,
    'created', existing.id is null
  );
end;
$$;

revoke all on function public.submit_property_lead(text, text, text, text, text, text) from public;
grant execute on function public.submit_property_lead(text, text, text, text, text, text) to anon, authenticated;
