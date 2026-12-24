-- Contacts board: many properties per contact, and contact-to-contact relationships.
-- Run after 202612240006_listing_feature_sections.sql.

create table if not exists public.contact_properties (
  contact_id uuid not null references public.contacts (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (contact_id, property_id)
);

create table if not exists public.contact_relationships (
  contact_id uuid not null references public.contacts (id) on delete cascade,
  related_contact_id uuid not null references public.contacts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  relationship text not null default 'Related',
  created_at timestamptz not null default now(),
  primary key (contact_id, related_contact_id),
  check (contact_id <> related_contact_id)
);

create index if not exists contact_properties_user_id_idx
  on public.contact_properties (user_id);
create index if not exists contact_properties_property_id_idx
  on public.contact_properties (property_id);
create index if not exists contact_relationships_user_id_idx
  on public.contact_relationships (user_id);
create index if not exists contact_relationships_related_idx
  on public.contact_relationships (related_contact_id);

alter table public.contact_properties enable row level security;
alter table public.contact_relationships enable row level security;

drop policy if exists "contact properties owner" on public.contact_properties;
create policy "contact properties owner"
on public.contact_properties
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = contact_properties.contact_id
      and contacts.user_id = auth.uid()
  )
  and exists (
    select 1 from public.properties
    where properties.id = contact_properties.property_id
      and properties.user_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = contact_properties.contact_id
      and contacts.user_id = auth.uid()
  )
  and exists (
    select 1 from public.properties
    where properties.id = contact_properties.property_id
      and properties.user_id = auth.uid()
  )
);

drop policy if exists "contact relationships owner" on public.contact_relationships;
create policy "contact relationships owner"
on public.contact_relationships
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = contact_relationships.contact_id
      and contacts.user_id = auth.uid()
  )
  and exists (
    select 1 from public.contacts as related
    where related.id = contact_relationships.related_contact_id
      and related.user_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = contact_relationships.contact_id
      and contacts.user_id = auth.uid()
  )
  and exists (
    select 1 from public.contacts as related
    where related.id = contact_relationships.related_contact_id
      and related.user_id = auth.uid()
  )
);

notify pgrst, 'reload schema';
