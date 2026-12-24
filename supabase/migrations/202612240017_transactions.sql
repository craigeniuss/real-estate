-- Lightweight transaction pipeline for missed deadlines.
-- Run after 202612240016_marketing.sql.
-- Contact types and home_anniversary already exist from 202612240012_contact_crm_fields.sql.
-- Close writes Past Client on the contact types and home_anniversary on the contact.
-- Pending columns remain so a close can still apply those values if the CRM columns are missing.

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  contact_id uuid references public.contacts (id) on delete set null,
  property_id uuid references public.properties (id) on delete set null,
  title text not null,
  stage text not null default 'under_contract'
    check (stage in ('under_contract', 'inspection', 'appraisal', 'clear_to_close', 'closed')),
  notes text,
  contract_date date,
  earnest_money_due date,
  inspection_deadline date,
  appraisal_deadline date,
  financing_deadline date,
  closing_date date,
  closed_at timestamptz,
  home_anniversary date,
  pending_contact_type text,
  pending_home_anniversary date,
  contact_fields_applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint transactions_title_not_blank check (length(trim(title)) > 0),
  constraint transactions_has_party check (contact_id is not null or property_id is not null)
);

create index if not exists transactions_user_stage_idx
  on public.transactions (user_id, stage, updated_at desc);
create index if not exists transactions_contact_id_idx
  on public.transactions (contact_id);
create index if not exists transactions_property_id_idx
  on public.transactions (property_id);
create index if not exists transactions_pending_close_idx
  on public.transactions (user_id, contact_fields_applied_at)
  where stage = 'closed' and contact_id is not null;

create table if not exists public.transaction_checklist_items (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  stage text not null
    check (stage in ('under_contract', 'inspection', 'appraisal', 'clear_to_close', 'closed')),
  label text not null,
  due_date date,
  completed_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint transaction_checklist_label_not_blank check (length(trim(label)) > 0)
);

create index if not exists transaction_checklist_transaction_idx
  on public.transaction_checklist_items (transaction_id, stage, position);
create index if not exists transaction_checklist_user_due_idx
  on public.transaction_checklist_items (user_id, due_date)
  where completed_at is null;

create table if not exists public.transaction_notes (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  constraint transaction_notes_body_not_blank check (length(trim(body)) > 0)
);

create index if not exists transaction_notes_transaction_idx
  on public.transaction_notes (transaction_id, created_at desc);

alter table public.transactions enable row level security;
alter table public.transaction_checklist_items enable row level security;
alter table public.transaction_notes enable row level security;

drop policy if exists "transactions owner" on public.transactions;
create policy "transactions owner"
on public.transactions
for all
to authenticated
using (user_id = auth.uid())
with check (
  user_id = auth.uid()
  and (
    contact_id is null
    or exists (
      select 1 from public.contacts
      where contacts.id = transactions.contact_id
        and contacts.user_id = auth.uid()
    )
  )
  and (
    property_id is null
    or exists (
      select 1 from public.properties
      where properties.id = transactions.property_id
        and properties.user_id = auth.uid()
    )
  )
);

drop policy if exists "transaction checklist owner" on public.transaction_checklist_items;
create policy "transaction checklist owner"
on public.transaction_checklist_items
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.transactions
    where transactions.id = transaction_checklist_items.transaction_id
      and transactions.user_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.transactions
    where transactions.id = transaction_checklist_items.transaction_id
      and transactions.user_id = auth.uid()
  )
);

drop policy if exists "transaction notes owner" on public.transaction_notes;
create policy "transaction notes owner"
on public.transaction_notes
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.transactions
    where transactions.id = transaction_notes.transaction_id
      and transactions.user_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.transactions
    where transactions.id = transaction_notes.transaction_id
      and transactions.user_id = auth.uid()
  )
);

notify pgrst, 'reload schema';
