-- Extra text columns on the signed-in Contacts and Properties boards.
-- Run after 202612240007_contact_board_links.sql.

create table if not exists public.board_columns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  board text not null check (board in ('contacts', 'properties')),
  name text not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  constraint board_columns_name_not_blank check (length(trim(name)) > 0)
);

create unique index if not exists board_columns_user_board_name_idx
  on public.board_columns (user_id, board, lower(name));

create index if not exists board_columns_user_board_idx
  on public.board_columns (user_id, board, position, created_at);

create table if not exists public.board_column_values (
  column_id uuid not null references public.board_columns (id) on delete cascade,
  row_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  value text,
  updated_at timestamptz not null default now(),
  primary key (column_id, row_id)
);

create index if not exists board_column_values_user_id_idx
  on public.board_column_values (user_id);
create index if not exists board_column_values_row_id_idx
  on public.board_column_values (row_id);

alter table public.board_columns enable row level security;
alter table public.board_column_values enable row level security;

drop policy if exists "board columns owner" on public.board_columns;
create policy "board columns owner"
on public.board_columns
for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "board column values owner" on public.board_column_values;
create policy "board column values owner"
on public.board_column_values
for all
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.board_columns
    where board_columns.id = board_column_values.column_id
      and board_columns.user_id = auth.uid()
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.board_columns
    where board_columns.id = board_column_values.column_id
      and board_columns.user_id = auth.uid()
  )
);

notify pgrst, 'reload schema';
