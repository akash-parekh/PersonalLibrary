-- First vertical slice: private manual-entry library. No inventory seed data.
create function public.valid_isbn(value text) returns boolean
language plpgsql immutable strict set search_path = '' as $$
declare total integer := 0; digit integer;
begin
  if value ~ '^[0-9]{9}[0-9X]$' then
    for i in 1..10 loop
      digit := case when substr(value, i, 1) = 'X' then 10 else substr(value, i, 1)::integer end;
      total := total + digit * (11 - i);
    end loop;
    return total % 11 = 0;
  elsif value ~ '^97[89][0-9]{10}$' then
    for i in 1..13 loop
      total := total + substr(value, i, 1)::integer * case when i % 2 = 0 then 3 else 1 end;
    end loop;
    return total % 10 = 0;
  end if;
  return false;
end;
$$;

create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  author text not null default '',
  isbn text check (isbn is null or public.valid_isbn(isbn)),
  genre text not null default '',
  series text not null default '',
  ownership text not null default 'Not Owned' check (ownership in ('Owned', 'Want to Buy', 'Not Owned')),
  reading text not null default 'Untracked' check (reading in ('Untracked', 'Want to Read', 'Reading', 'Read', 'On Hold', 'Did Not Finish')),
  priority text not null default 'Normal' check (priority in ('High', 'Normal', 'Low')),
  progress integer check (progress >= 0),
  progress_unit text not null default 'pages' check (progress_unit in ('pages', 'percent')),
  total_pages integer check (total_pages > 0),
  rating smallint check (rating between 1 and 5),
  notes text not null default '',
  started date,
  finished date,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version bigint not null default 1,
  constraint books_progress_range check (
    (progress_unit <> 'percent' or progress <= 100) and
    (progress_unit <> 'pages' or total_pages is null or progress <= total_pages)
  ),
  constraint books_date_order check (finished >= started)
);

-- Matches current UI duplicate rules, including archived records.
create unique index books_user_isbn on public.books(user_id, isbn) where isbn is not null;
create unique index books_user_title_author on public.books(user_id, lower(btrim(title)), lower(btrim(author))) where length(btrim(author)) > 0;
create index books_user_created on public.books(user_id, created_at desc, id);

create function public.prepare_book_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.title := btrim(new.title);
  new.author := btrim(new.author);
  new.genre := btrim(new.genre);
  new.series := btrim(new.series);
  new.isbn := nullif(upper(regexp_replace(new.isbn, '[[:space:]-]', '', 'g')), '');
  if TG_OP = 'UPDATE' then
    new.id := old.id;
    new.user_id := old.user_id;
    new.created_at := old.created_at;
    new.version := old.version + 1;
  else
    new.created_at := now();
    new.version := 1;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger prepare_book_write before insert or update on public.books
for each row execute function public.prepare_book_write();

alter table public.books enable row level security;
revoke all on public.books from anon, authenticated;
grant select, insert, update, delete on public.books to authenticated;
create policy books_select on public.books for select to authenticated using ((select auth.uid()) = user_id);
create policy books_insert on public.books for insert to authenticated with check ((select auth.uid()) = user_id);
create policy books_update on public.books for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy books_delete on public.books for delete to authenticated using ((select auth.uid()) = user_id);
revoke execute on function public.prepare_book_write() from public, anon, authenticated;
