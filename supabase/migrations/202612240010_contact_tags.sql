-- Contact tags on the signed-in Contacts board.
-- Run after 202612240009_board_column_types.sql.

create table if not exists public.contact_tags (
  contact_id uuid not null references public.contacts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  primary key (contact_id, name),
  constraint contact_tags_name_not_blank check (length(trim(name)) > 0),
  constraint contact_tags_name_length check (char_length(name) <= 40)
);

create unique index if not exists contact_tags_contact_lower_name_idx
  on public.contact_tags (contact_id, lower(name));

create index if not exists contact_tags_user_id_idx
  on public.contact_tags (user_id);

create index if not exists contact_tags_user_name_idx
  on public.contact_tags (user_id, lower(name));

alter table public.contact_tags enable row level security;

drop policy if exists "contact tags owner" on public.contact_tags;
create policy "contact tags owner"
on public.contact_tags
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = contact_tags.contact_id
      and contacts.user_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.contacts
    where contacts.id = contact_tags.contact_id
      and contacts.user_id = auth.uid()
  )
);

notify pgrst, 'reload schema';
