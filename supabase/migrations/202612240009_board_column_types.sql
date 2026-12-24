-- Column types for extra Contacts and Properties board columns.
-- Run after 202612240008_board_custom_columns.sql.
-- Existing extra columns keep type 'text' and their current values.

alter table public.board_columns
  add column if not exists type text not null default 'text';

alter table public.board_columns
  drop constraint if exists board_columns_type_check;

alter table public.board_columns
  add constraint board_columns_type_check
  check (type in ('text', 'number', 'date', 'checkbox', 'link', 'file', 'phone', 'email', 'address'));

insert into storage.buckets (id, name, public, file_size_limit)
values ('board-column-files', 'board-column-files', false, 8388608)
on conflict (id) do update
set public = false,
    file_size_limit = 8388608;

drop policy if exists "board column files owner write" on storage.objects;
create policy "board column files owner write"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'board-column-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "board column files owner update" on storage.objects;
create policy "board column files owner update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'board-column-files'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'board-column-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "board column files owner delete" on storage.objects;
create policy "board column files owner delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'board-column-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "board column files owner read" on storage.objects;
create policy "board column files owner read"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'board-column-files'
  and (storage.foldername(name))[1] = auth.uid()::text
);

notify pgrst, 'reload schema';
