-- Timestamped contact notes.
-- Run after 202612230001_init.sql.

create table if not exists public.contact_notes (
  id uuid primary key default gen_random_uuid(),
  contact_id uuid not null references public.contacts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists contact_notes_contact_id_idx
  on public.contact_notes (contact_id, created_at desc);

alter table public.contact_notes enable row level security;

drop policy if exists "contact notes owner" on public.contact_notes;
create policy "contact notes owner"
on public.contact_notes
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = contact_notes.contact_id
      and contacts.user_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = contact_notes.contact_id
      and contacts.user_id = auth.uid()
  )
);

-- Carry forward any existing single-field notes as the first timestamped entry.
insert into public.contact_notes (contact_id, user_id, body, created_at)
select contacts.id, contacts.user_id, contacts.notes, contacts.updated_at
from public.contacts
where contacts.notes is not null
  and length(trim(contacts.notes)) > 0
  and not exists (
    select 1 from public.contact_notes
    where contact_notes.contact_id = contacts.id
  );
