-- Marketing Manager campaigns, plus a category on the existing Email templates.
-- Reuses email_lists, email_subscribers, email_tags, and email_templates from
-- 202612240011_email_lists.sql. Does not drop or replace those tables.
-- Run after 202612240011_email_lists.sql, 202612240012_contact_crm_fields.sql, and 202612240013_contact_automations.sql.
-- Paste this into the Supabase SQL editor for the hosted project and run it.

alter table public.email_templates
  add column if not exists category text;

alter table public.email_templates
  drop constraint if exists email_templates_category_check;

alter table public.email_templates
  add constraint email_templates_category_check
  check (
    category is null
    or category in (
      'Just Listed',
      'Just Sold',
      'Market Update',
      'Past Client Check-in',
      'Buyer Alert',
      'Recruiting'
    )
  );

create index if not exists email_templates_user_category_idx
  on public.email_templates (user_id, category);

create table if not exists public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  template_id uuid references public.email_templates (id) on delete set null,
  property_id uuid references public.properties (id) on delete set null,
  subject text not null default '',
  blocks jsonb not null default '[]'::jsonb,
  status text not null default 'draft'
    check (status in (
      'draft',
      'scheduled',
      'queued',
      'sending',
      'sent',
      'partial',
      'failed'
    )),
  audience jsonb not null default '{"listIds":[],"tagIds":[]}'::jsonb,
  scheduled_at timestamptz,
  sent_at timestamptz,
  recipient_count integer not null default 0,
  sent_count integer not null default 0,
  skipped_count integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_campaigns_name_not_blank check (length(trim(name)) > 0),
  constraint marketing_campaigns_name_length check (char_length(name) <= 120)
);

create index if not exists marketing_campaigns_user_id_idx
  on public.marketing_campaigns (user_id, created_at desc);

create index if not exists marketing_campaigns_due_idx
  on public.marketing_campaigns (user_id, status, scheduled_at);

alter table public.marketing_campaigns enable row level security;

drop policy if exists "marketing campaigns owner" on public.marketing_campaigns;
create policy "marketing campaigns owner"
on public.marketing_campaigns
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

notify pgrst, 'reload schema';
