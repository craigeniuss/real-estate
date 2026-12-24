-- Investable CRM schema
-- Run this in the Supabase SQL editor, or with the Supabase CLI:
--   supabase db push
-- Enable Email auth separately: Authentication → Providers → Email.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text,
  phone text,
  email text,
  brokerage text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  status text not null check (
    status in (
      'Active Clients',
      'A',
      'B',
      'C',
      'D',
      'Past Clients',
      'SOI',
      'Not Right Now'
    )
  ),
  last_touch date,
  follow_up_date date,
  phone text,
  phone_2 text,
  email text,
  email_2 text,
  notes text,
  group_id uuid references public.groups (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  address text not null,
  slug text not null unique,
  stage text not null check (
    stage in (
      'lease',
      'hopeful',
      'coming soon',
      'active',
      'negotiation',
      'under contract',
      'closing',
      'sold',
      'cancelled'
    )
  ),
  price numeric,
  beds numeric,
  baths numeric,
  square_feet integer,
  notes text,
  erts_bba_expiration date,
  seller_disclosure_deadline date,
  due_diligence_deadline date,
  finance_deadline date,
  appraisal_deadline date,
  settlement_deadline date,
  earnest_money numeric,
  commissions text,
  public_visible boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.property_photos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  url text not null,
  caption text,
  "order" integer not null default 0
);

create index if not exists contacts_user_id_idx on public.contacts (user_id);
create index if not exists contacts_follow_up_idx on public.contacts (user_id, follow_up_date);
create index if not exists groups_user_id_idx on public.groups (user_id);
create index if not exists properties_user_id_idx on public.properties (user_id);
create index if not exists properties_slug_idx on public.properties (slug);
create index if not exists property_photos_property_id_idx on public.property_photos (property_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

drop trigger if exists contacts_updated_at on public.contacts;
create trigger contacts_updated_at
before update on public.contacts
for each row execute procedure public.set_updated_at();

drop trigger if exists properties_updated_at on public.properties;
create trigger properties_updated_at
before update on public.properties
for each row execute procedure public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, phone, email)
  values (new.id, new.phone, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.contacts enable row level security;
alter table public.properties enable row level security;
alter table public.property_photos enable row level security;

drop policy if exists "profiles self" on public.profiles;
create policy "profiles self"
on public.profiles
for all
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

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
  )
);

drop policy if exists "groups owner" on public.groups;
create policy "groups owner"
on public.groups
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "contacts owner" on public.contacts;
create policy "contacts owner"
on public.contacts
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "properties owner" on public.properties;
create policy "properties owner"
on public.properties
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "properties public read" on public.properties;
create policy "properties public read"
on public.properties
for select
to anon, authenticated
using (public_visible = true);

drop policy if exists "photos owner" on public.property_photos;
create policy "photos owner"
on public.property_photos
for all
to authenticated
using (
  exists (
    select 1 from public.properties
    where properties.id = property_photos.property_id
      and properties.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.properties
    where properties.id = property_photos.property_id
      and properties.user_id = auth.uid()
  )
);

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
  )
);

insert into storage.buckets (id, name, public)
values ('property-photos', 'property-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "photo objects owner write" on storage.objects;
create policy "photo objects owner write"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'property-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "photo objects owner update" on storage.objects;
create policy "photo objects owner update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'property-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "photo objects owner delete" on storage.objects;
create policy "photo objects owner delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'property-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "photo objects public read" on storage.objects;
create policy "photo objects public read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'property-photos');
