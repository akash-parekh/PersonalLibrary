insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('book-covers','book-covers',false,5242880,array['image/jpeg','image/png','image/webp']);

alter table public.books add column cover jsonb,
add constraint valid_cover check (cover is null or coalesce(
  jsonb_typeof(cover) = 'object' and octet_length(cover::text) <= 2048 and
  case cover->>'source'
    when 'Upload' then
      cover - 'source' - 'path' = '{}'::jsonb and
      cover->>'path' ~ ('^' || user_id::text || '/[0-9a-f-]{36}[.](jpeg|png|webp)$')
    when 'Hardcover' then
      cover->>'id' ~ '^[0-9]+$' and
      cover->>'url' ~ '^https://hardcover[.]app/books/[0-9]+/editions$' and
      cover->>'image' ~ '^https://assets[.]hardcover[.]app/[a-zA-Z0-9_./%-]+$'
    when 'Google Books' then
      cover->>'id' ~ '^[a-zA-Z0-9_-]+$' and
      cover->>'url' = 'https://books.google.com/books?id=' || (cover->>'id') and
      cover->>'image' ~ '^https://books[.]google[.]com/books/content[?][a-zA-Z0-9_=&%-]+$'
    else false end, false));

create index books_cover_path on public.books ((cover->>'path')) where cover is not null;

create policy covers_insert on storage.objects for insert to authenticated
with check (bucket_id = 'book-covers' and
  name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}[.](jpeg|png|webp)$'));

create policy covers_read on storage.objects for select to authenticated
using (bucket_id = 'book-covers' and split_part(name,'/',1) = (select auth.uid())::text);

-- Immutable objects. Even ambiguous write failures must leave committed covers intact.
create policy covers_remove on storage.objects for delete to authenticated
using (bucket_id = 'book-covers' and split_part(name,'/',1) = (select auth.uid())::text
  and not exists (select 1 from public.books b where b.cover is not null and b.cover->>'path' = storage.objects.name));
