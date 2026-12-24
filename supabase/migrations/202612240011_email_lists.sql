-- Email lists, subscribers, tags, and templates for the signed-in agent.
-- Management only. This does not send email.
-- Run after 202612240010_contact_tags.sql.

create table if not exists public.email_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint email_lists_name_not_blank check (length(trim(name)) > 0),
  constraint email_lists_name_length check (char_length(name) <= 80)
);

create unique index if not exists email_lists_user_name_idx
  on public.email_lists (user_id, lower(name));

create index if not exists email_lists_user_id_idx
  on public.email_lists (user_id, created_at);

create table if not exists public.email_subscribers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  email text not null,
  status text not null default 'subscribed'
    check (status in ('subscribed', 'unsubscribed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint email_subscribers_name_not_blank check (length(trim(name)) > 0),
  constraint email_subscribers_email_not_blank check (length(trim(email)) > 0),
  constraint email_subscribers_email_length check (char_length(email) <= 254)
);

create unique index if not exists email_subscribers_user_email_idx
  on public.email_subscribers (user_id, lower(email));

create index if not exists email_subscribers_user_status_idx
  on public.email_subscribers (user_id, status);

create table if not exists public.email_list_members (
  list_id uuid not null references public.email_lists (id) on delete cascade,
  subscriber_id uuid not null references public.email_subscribers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (list_id, subscriber_id)
);

create index if not exists email_list_members_user_id_idx
  on public.email_list_members (user_id);
create index if not exists email_list_members_subscriber_id_idx
  on public.email_list_members (subscriber_id);

create table if not exists public.email_tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  constraint email_tags_name_not_blank check (length(trim(name)) > 0),
  constraint email_tags_name_length check (char_length(name) <= 40)
);

create unique index if not exists email_tags_user_name_idx
  on public.email_tags (user_id, lower(name));

create index if not exists email_tags_user_id_idx
  on public.email_tags (user_id);

create table if not exists public.email_subscriber_tags (
  subscriber_id uuid not null references public.email_subscribers (id) on delete cascade,
  tag_id uuid not null references public.email_tags (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (subscriber_id, tag_id)
);

create index if not exists email_subscriber_tags_user_id_idx
  on public.email_subscriber_tags (user_id);
create index if not exists email_subscriber_tags_tag_id_idx
  on public.email_subscriber_tags (tag_id);

create table if not exists public.email_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  subject text not null default '',
  blocks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint email_templates_name_not_blank check (length(trim(name)) > 0),
  constraint email_templates_name_length check (char_length(name) <= 120)
);

create index if not exists email_templates_user_id_idx
  on public.email_templates (user_id, updated_at desc);

alter table public.email_lists enable row level security;
alter table public.email_subscribers enable row level security;
alter table public.email_list_members enable row level security;
alter table public.email_tags enable row level security;
alter table public.email_subscriber_tags enable row level security;
alter table public.email_templates enable row level security;

drop policy if exists "email lists owner" on public.email_lists;
create policy "email lists owner"
on public.email_lists
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "email subscribers owner" on public.email_subscribers;
create policy "email subscribers owner"
on public.email_subscribers
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "email list members owner" on public.email_list_members;
create policy "email list members owner"
on public.email_list_members
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.email_lists
    where email_lists.id = email_list_members.list_id
      and email_lists.user_id = auth.uid()
  )
  and exists (
    select 1 from public.email_subscribers
    where email_subscribers.id = email_list_members.subscriber_id
      and email_subscribers.user_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.email_lists
    where email_lists.id = email_list_members.list_id
      and email_lists.user_id = auth.uid()
  )
  and exists (
    select 1 from public.email_subscribers
    where email_subscribers.id = email_list_members.subscriber_id
      and email_subscribers.user_id = auth.uid()
  )
);

drop policy if exists "email tags owner" on public.email_tags;
create policy "email tags owner"
on public.email_tags
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "email subscriber tags owner" on public.email_subscriber_tags;
create policy "email subscriber tags owner"
on public.email_subscriber_tags
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.email_subscribers
    where email_subscribers.id = email_subscriber_tags.subscriber_id
      and email_subscribers.user_id = auth.uid()
  )
  and exists (
    select 1 from public.email_tags
    where email_tags.id = email_subscriber_tags.tag_id
      and email_tags.user_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.email_subscribers
    where email_subscribers.id = email_subscriber_tags.subscriber_id
      and email_subscribers.user_id = auth.uid()
  )
  and exists (
    select 1 from public.email_tags
    where email_tags.id = email_subscriber_tags.tag_id
      and email_tags.user_id = auth.uid()
  )
);

drop policy if exists "email templates owner" on public.email_templates;
create policy "email templates owner"
on public.email_templates
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

notify pgrst, 'reload schema';
