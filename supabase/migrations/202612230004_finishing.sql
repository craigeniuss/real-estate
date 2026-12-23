-- Finishing touches: brokerage logo, archive, in-app lead notifications, and public page views.

alter table public.profiles
  add column if not exists logo_url text;

alter table public.contacts
  add column if not exists archived_at timestamptz;

alter table public.properties
  add column if not exists archived_at timestamptz;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'lead',
  title text not null,
  body text not null,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  viewed_at timestamptz not null default now()
);

create index if not exists notifications_user_id_idx on public.notifications (user_id, created_at desc);
create index if not exists page_views_user_id_idx on public.page_views (user_id, viewed_at desc);
create index if not exists contacts_archived_at_idx on public.contacts (user_id, archived_at);
create index if not exists properties_archived_at_idx on public.properties (user_id, archived_at);

alter table public.notifications enable row level security;
alter table public.page_views enable row level security;

drop policy if exists "notifications owner" on public.notifications;
create policy "notifications owner"
on public.notifications
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "page views owner" on public.page_views;
create policy "page views owner"
on public.page_views
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "properties public read" on public.properties;
create policy "properties public read"
on public.properties
for select
to anon, authenticated
using (public_visible = true and archived_at is null);

drop policy if exists "photos public read" on public.property_photos;
create policy "photos public read"
on public.property_photos
for select
to anon, authenticated
using (
  exists (
    select 1 from public.properties
    where properties.id = property_photos.property_id
      and properties.public_visible = true
      and properties.archived_at is null
  )
);

drop policy if exists "profiles public agent" on public.profiles;
create policy "profiles public agent"
on public.profiles
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.properties
    where properties.user_id = profiles.id
      and properties.public_visible = true
      and properties.archived_at is null
  )
);

create or replace function public.record_public_view(p_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  listing public.properties%rowtype;
begin
  select *
    into listing
  from public.properties
  where slug = p_slug
    and public_visible = true
    and archived_at is null;

  if not found then
    return;
  end if;

  insert into public.page_views (property_id, user_id)
  values (listing.id, listing.user_id);
end;
$$;

revoke all on function public.record_public_view(text) from public;
grant execute on function public.record_public_view(text) to anon, authenticated;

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
      archived_at = null,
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

  insert into public.notifications (user_id, kind, title, body, href)
  values (
    listing.user_id,
    'lead',
    intent_label || ' for ' || listing.address,
    trim(p_name) || ' · ' || coalesce(nullif(trim(p_phone), ''), nullif(email_norm, ''), 'No contact method'),
    '/contacts/' || contact_id::text
  );

  return jsonb_build_object(
    'contact_id', contact_id,
    'status', next_status,
    'created', existing.id is null
  );
end;
$$;

revoke all on function public.submit_property_lead(text, text, text, text, text, text) from public;
grant execute on function public.submit_property_lead(text, text, text, text, text, text) to anon, authenticated;
