-- Recruiting page, prospect pipeline, and recruiting email templates.
-- Run after 202612240011_email_lists.sql.
-- Adds contact status "Recruiting Prospect". Public submissions create that contact
-- and a pipeline row. Recruiting templates stay in their own table and can also be
-- copied into email_templates for Email / Marketing Manager. This migration does
-- not send email.

do $$
declare
  conname text;
begin
  for conname in
    select c.conname
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'contacts'
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) ilike '%status%'
  loop
    execute format('alter table public.contacts drop constraint if exists %I', conname);
  end loop;
end $$;

alter table public.contacts
  add constraint contacts_status_check
  check (
    status in (
      'Active Clients',
      'A',
      'B',
      'C',
      'D',
      'Past Clients',
      'SOI',
      'Not Right Now',
      'Recruiting Prospect'
    )
  );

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
    when 'Recruiting Prospect' then 15
    when 'Not Right Now' then 10
    else 0
  end;
$$;

create table if not exists public.recruiting_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  public_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recruiting_prospects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  contact_id uuid not null references public.contacts (id) on delete cascade,
  stage text not null default 'New'
    check (stage in ('New', 'Contacted', 'Interview Scheduled', 'Offer', 'Joined')),
  license_status text,
  experience text,
  source text not null default 'public_form',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recruiting_prospects_contact_unique unique (contact_id)
);

create index if not exists recruiting_prospects_user_stage_idx
  on public.recruiting_prospects (user_id, stage, created_at desc);

create table if not exists public.recruiting_email_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null,
  name text not null,
  subject text not null default '',
  body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint recruiting_email_templates_name_not_blank check (length(trim(name)) > 0),
  constraint recruiting_email_templates_slug_not_blank check (length(trim(slug)) > 0)
);

create unique index if not exists recruiting_email_templates_user_slug_idx
  on public.recruiting_email_templates (user_id, slug);

create index if not exists recruiting_email_templates_user_id_idx
  on public.recruiting_email_templates (user_id, updated_at desc);

drop trigger if exists recruiting_settings_updated_at on public.recruiting_settings;
create trigger recruiting_settings_updated_at
before update on public.recruiting_settings
for each row execute procedure public.set_updated_at();

drop trigger if exists recruiting_prospects_updated_at on public.recruiting_prospects;
create trigger recruiting_prospects_updated_at
before update on public.recruiting_prospects
for each row execute procedure public.set_updated_at();

drop trigger if exists recruiting_email_templates_updated_at on public.recruiting_email_templates;
create trigger recruiting_email_templates_updated_at
before update on public.recruiting_email_templates
for each row execute procedure public.set_updated_at();

alter table public.recruiting_settings enable row level security;
alter table public.recruiting_prospects enable row level security;
alter table public.recruiting_email_templates enable row level security;

drop policy if exists "recruiting settings owner" on public.recruiting_settings;
create policy "recruiting settings owner"
on public.recruiting_settings
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "recruiting prospects owner" on public.recruiting_prospects;
create policy "recruiting prospects owner"
on public.recruiting_prospects
for all
to authenticated
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = recruiting_prospects.contact_id
      and contacts.user_id = auth.uid()
  )
);

drop policy if exists "recruiting email templates owner" on public.recruiting_email_templates;
create policy "recruiting email templates owner"
on public.recruiting_email_templates
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create or replace function public.recruiting_owner_id()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_id uuid;
begin
  select user_id
    into owner_id
  from public.recruiting_settings
  where public_enabled = true
  order by created_at asc
  limit 1;

  if owner_id is null then
    select id
      into owner_id
    from public.profiles
    order by created_at asc
    limit 1;
  end if;

  return owner_id;
end;
$$;

revoke all on function public.recruiting_owner_id() from public;
grant execute on function public.recruiting_owner_id() to anon, authenticated;

create or replace function public.submit_recruiting_interest(
  p_name text,
  p_phone text,
  p_email text,
  p_license_status text,
  p_experience text,
  p_message text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid;
  existing public.contacts%rowtype;
  v_contact_id uuid;
  v_prospect_id uuid;
  v_phone_digits text;
  v_email_norm text;
  v_license_text text;
  v_experience_text text;
  v_note_body text;
  v_keep_status text;
begin
  if length(trim(coalesce(p_name, ''))) = 0 then
    raise exception 'Name is required.';
  end if;

  v_phone_digits := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_email_norm := lower(trim(coalesce(p_email, '')));

  if length(v_phone_digits) < 7 and v_email_norm = '' then
    raise exception 'Enter a phone number or an email.';
  end if;

  v_owner_id := public.recruiting_owner_id();
  if v_owner_id is null then
    raise exception 'Recruiting is not available yet.';
  end if;

  v_license_text := nullif(trim(coalesce(p_license_status, '')), '');
  v_experience_text := nullif(trim(coalesce(p_experience, '')), '');

  select *
    into existing
  from public.contacts
  where user_id = v_owner_id
    and (
      (v_phone_digits <> '' and (
        regexp_replace(coalesce(phone, ''), '\D', '', 'g') = v_phone_digits
        or regexp_replace(coalesce(phone_2, ''), '\D', '', 'g') = v_phone_digits
      ))
      or (v_email_norm <> '' and (
        lower(coalesce(email, '')) = v_email_norm
        or lower(coalesce(email_2, '')) = v_email_norm
      ))
    )
  order by updated_at desc
  limit 1;

  if found then
    v_contact_id := existing.id;
    if existing.status in ('Active Clients', 'Past Clients') then
      v_keep_status := existing.status;
    else
      v_keep_status := 'Recruiting Prospect';
    end if;

    update public.contacts
    set
      name = coalesce(nullif(trim(p_name), ''), existing.name),
      phone = coalesce(nullif(trim(p_phone), ''), existing.phone),
      email = coalesce(nullif(v_email_norm, ''), existing.email),
      status = v_keep_status,
      last_touch = current_date,
      archived_at = null,
      updated_at = now()
    where id = v_contact_id;
  else
    insert into public.contacts (
      user_id, name, status, last_touch, phone, email
    ) values (
      v_owner_id,
      trim(p_name),
      'Recruiting Prospect',
      current_date,
      nullif(trim(p_phone), ''),
      nullif(v_email_norm, '')
    )
    returning id into v_contact_id;
  end if;

  insert into public.recruiting_prospects (
    user_id, contact_id, stage, license_status, experience, source
  ) values (
    v_owner_id,
    v_contact_id,
    'New',
    v_license_text,
    v_experience_text,
    'public_form'
  )
  on conflict (contact_id) do update
  set
    license_status = coalesce(excluded.license_status, public.recruiting_prospects.license_status),
    experience = coalesce(excluded.experience, public.recruiting_prospects.experience),
    source = 'public_form',
    updated_at = now()
  returning id into v_prospect_id;

  v_note_body := 'Recruiting interest' || E'\n'
    || 'Name: ' || trim(p_name) || E'\n'
    || 'Phone: ' || coalesce(nullif(trim(p_phone), ''), '—') || E'\n'
    || 'Email: ' || coalesce(nullif(v_email_norm, ''), '—') || E'\n'
    || 'License: ' || coalesce(v_license_text, '—') || E'\n'
    || 'Experience: ' || coalesce(v_experience_text, '—') || E'\n'
    || coalesce(nullif(trim(p_message), ''), 'No message.');

  insert into public.contact_notes (contact_id, user_id, body)
  values (v_contact_id, v_owner_id, v_note_body);

  insert into public.notifications (user_id, kind, title, body, href)
  values (
    v_owner_id,
    'recruiting',
    'Recruiting interest from ' || trim(p_name),
    coalesce(nullif(trim(p_phone), ''), nullif(v_email_norm, ''), 'No contact method'),
    '/recruiting/pipeline'
  );

  return jsonb_build_object(
    'contact_id', v_contact_id,
    'prospect_id', v_prospect_id,
    'status', 'Recruiting Prospect',
    'created', existing.id is null
  );
end;
$$;

revoke all on function public.submit_recruiting_interest(text, text, text, text, text, text) from public;
grant execute on function public.submit_recruiting_interest(text, text, text, text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
