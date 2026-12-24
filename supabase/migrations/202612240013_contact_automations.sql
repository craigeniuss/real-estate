-- Signed-in automations: morning digest, website lead replies, trigger sequences,
-- contact dates automations need, and a log of every automated action.
-- Run after 202612240012_contact_crm_fields.sql.

create table if not exists public.contact_automation_facts (
  contact_id uuid primary key references public.contacts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  closing_date date,
  home_anniversary date,
  recruiting boolean not null default false,
  website_lead_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists contact_automation_facts_user_id_idx
  on public.contact_automation_facts (user_id);
create index if not exists contact_automation_facts_recruiting_idx
  on public.contact_automation_facts (user_id, recruiting)
  where recruiting = true;
create index if not exists contact_automation_facts_closing_idx
  on public.contact_automation_facts (user_id, closing_date);
create index if not exists contact_automation_facts_anniversary_idx
  on public.contact_automation_facts (user_id, home_anniversary);

create table if not exists public.automations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('morning_digest', 'website_lead_reply')),
  enabled boolean not null default false,
  send_email boolean not null default true,
  send_sms boolean not null default false,
  digest_hour integer not null default 7 check (digest_hour >= 0 and digest_hour <= 23),
  email_subject text not null default '',
  email_body text not null default '',
  sms_body text not null default '',
  last_run_on date,
  last_digest text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, kind)
);

create index if not exists automations_user_id_idx on public.automations (user_id);

create table if not exists public.automation_sequences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  enabled boolean not null default false,
  trigger_kind text not null check (trigger_kind in ('days_after_closing', 'home_anniversary')),
  delay_days integer not null default 0 check (delay_days >= 0 and delay_days <= 3650),
  send_email boolean not null default true,
  send_sms boolean not null default false,
  email_subject text not null default '',
  email_body text not null default '',
  sms_body text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint automation_sequences_name_not_blank check (length(trim(name)) > 0)
);

create index if not exists automation_sequences_user_id_idx
  on public.automation_sequences (user_id, created_at);

create table if not exists public.automation_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  contact_id uuid references public.contacts (id) on delete cascade,
  automation_kind text not null,
  sequence_id uuid references public.automation_sequences (id) on delete set null,
  channel text not null check (channel in ('email', 'sms', 'digest', 'in_app')),
  status text not null check (status in ('sent', 'skipped', 'needs_provider', 'failed', 'logged')),
  detail text,
  message_preview text,
  occurrence_on date,
  created_at timestamptz not null default now()
);

create index if not exists automation_logs_user_created_idx
  on public.automation_logs (user_id, created_at desc);
create index if not exists automation_logs_contact_idx
  on public.automation_logs (contact_id, created_at desc);

create unique index if not exists automation_logs_sequence_once_idx
  on public.automation_logs (user_id, contact_id, sequence_id, channel, occurrence_on)
  where sequence_id is not null and contact_id is not null and occurrence_on is not null;

alter table public.contact_automation_facts enable row level security;
alter table public.automations enable row level security;
alter table public.automation_sequences enable row level security;
alter table public.automation_logs enable row level security;

drop policy if exists "contact automation facts owner" on public.contact_automation_facts;
create policy "contact automation facts owner"
on public.contact_automation_facts
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = contact_automation_facts.contact_id
      and contacts.user_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = contact_automation_facts.contact_id
      and contacts.user_id = auth.uid()
  )
);

drop policy if exists "automations owner" on public.automations;
create policy "automations owner"
on public.automations
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "automation sequences owner" on public.automation_sequences;
create policy "automation sequences owner"
on public.automation_sequences
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "automation logs owner" on public.automation_logs;
create policy "automation logs owner"
on public.automation_logs
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop trigger if exists contact_automation_facts_updated_at on public.contact_automation_facts;
create trigger contact_automation_facts_updated_at
before update on public.contact_automation_facts
for each row execute procedure public.set_updated_at();

drop trigger if exists automations_updated_at on public.automations;
create trigger automations_updated_at
before update on public.automations
for each row execute procedure public.set_updated_at();

drop trigger if exists automation_sequences_updated_at on public.automation_sequences;
create trigger automation_sequences_updated_at
before update on public.automation_sequences
for each row execute procedure public.set_updated_at();

-- Public listing inquiries run as the visitor. These helpers look up the listing
-- owner, mark the website lead, and write the contact log without opening tables.
create or replace function public.website_lead_reply_context(
  p_slug text,
  p_contact_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  listing public.properties%rowtype;
  lead public.contacts%rowtype;
  automation public.automations%rowtype;
  agent public.profiles%rowtype;
begin
  if p_contact_id is null or length(trim(coalesce(p_slug, ''))) = 0 then
    return null;
  end if;

  select *
    into listing
  from public.properties
  where slug = trim(p_slug)
    and public_visible = true
    and archived_at is null;

  if not found then
    return null;
  end if;

  select *
    into lead
  from public.contacts
  where id = p_contact_id
    and user_id = listing.user_id
    and archived_at is null;

  if not found then
    return null;
  end if;

  insert into public.contact_automation_facts (contact_id, user_id, website_lead_at)
  values (lead.id, listing.user_id, now())
  on conflict (contact_id) do update
    set website_lead_at = now(),
        user_id = excluded.user_id;

  select *
    into automation
  from public.automations
  where user_id = listing.user_id
    and kind = 'website_lead_reply';

  select *
    into agent
  from public.profiles
  where id = listing.user_id;

  return jsonb_build_object(
    'user_id', listing.user_id,
    'contact_id', lead.id,
    'contact_name', lead.name,
    'contact_email', lead.email,
    'contact_phone', lead.phone,
    'listing_address', listing.address,
    'agent_name', agent.name,
    'enabled', coalesce(automation.enabled, false),
    'send_email', coalesce(automation.send_email, true),
    'send_sms', coalesce(automation.send_sms, false),
    'email_subject', coalesce(automation.email_subject, ''),
    'email_body', coalesce(automation.email_body, ''),
    'sms_body', coalesce(automation.sms_body, '')
  );
end;
$$;

revoke all on function public.website_lead_reply_context(text, uuid) from public;
grant execute on function public.website_lead_reply_context(text, uuid) to anon, authenticated;

create or replace function public.log_website_lead_automation(
  p_slug text,
  p_contact_id uuid,
  p_channel text,
  p_status text,
  p_detail text,
  p_message_preview text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  listing public.properties%rowtype;
begin
  if p_channel not in ('email', 'sms') then
    raise exception 'Unsupported channel.';
  end if;
  if p_status not in ('sent', 'skipped', 'needs_provider', 'failed', 'logged') then
    raise exception 'Unsupported status.';
  end if;

  select *
    into listing
  from public.properties
  where slug = trim(p_slug)
    and public_visible = true
    and archived_at is null;

  if not found then
    return;
  end if;

  if not exists (
    select 1 from public.contacts
    where id = p_contact_id
      and user_id = listing.user_id
  ) then
    return;
  end if;

  insert into public.automation_logs (
    user_id, contact_id, automation_kind, channel, status, detail, message_preview, occurrence_on
  ) values (
    listing.user_id,
    p_contact_id,
    'website_lead_reply',
    p_channel,
    p_status,
    nullif(trim(coalesce(p_detail, '')), ''),
    nullif(trim(coalesce(p_message_preview, '')), ''),
    current_date
  );
end;
$$;

revoke all on function public.log_website_lead_automation(text, uuid, text, text, text, text) from public;
grant execute on function public.log_website_lead_automation(text, uuid, text, text, text, text) to anon, authenticated;

create or replace function public.grokbot_morning_digest_for_key(p_api_key text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  hashed text;
  owner uuid;
  digest text;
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

  if owner is null then
    return null;
  end if;

  select last_digest
    into digest
  from public.automations
  where user_id = owner
    and kind = 'morning_digest';

  return digest;
end;
$$;

revoke all on function public.grokbot_morning_digest_for_key(text) from public;
grant execute on function public.grokbot_morning_digest_for_key(text) to anon, authenticated;

notify pgrst, 'reload schema';
