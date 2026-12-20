create table public.series_wishes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  priority text not null default 'Normal' check (priority in ('High','Normal','Low'))
);
create unique index series_wishes_owner_title on public.series_wishes(user_id,lower(btrim(title)));
alter table public.series_wishes enable row level security;
revoke all on public.series_wishes from public, anon, authenticated;
grant select, insert, delete, update(priority) on public.series_wishes to authenticated;
create policy own_wishes on public.series_wishes for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- One request, one transaction. Owner and managed fields always come from the database.
create function public.import_collection(owner_id uuid, records jsonb) returns integer
language plpgsql security invoker set search_path = '' as $$
declare item jsonb; position_in_file integer := 0;
begin
  if auth.uid() is null or auth.uid() is distinct from owner_id
    or jsonb_typeof(records) is distinct from 'array' or jsonb_array_length(records) < 1 then
    raise exception 'Invalid collection or account';
  end if;
  for item in select value from jsonb_array_elements(records) loop
    position_in_file := position_in_file + 1;
    begin
      if item->>'kind' = 'series' then
        insert into public.series_wishes(title,priority) values (item->>'title',item->>'priority');
      elsif item->>'kind' = 'book' then
        insert into public.books(title,author,isbn,genre,series,ownership,reading,priority,progress,
          progress_unit,total_pages,rating,notes,started,finished,archived_at)
        select title,author,isbn,genre,series,ownership,reading,priority,progress,
          progress_unit,total_pages,rating,notes,started,finished,archived_at
        from jsonb_populate_record(null::public.books,item);
      else
        raise exception 'Invalid kind';
      end if;
    exception
      when unique_violation then raise exception 'Record % duplicates an existing entry.', position_in_file;
      when others then raise exception 'Record % failed validation.', position_in_file;
    end;
  end loop;
  return position_in_file;
end;
$$;
revoke execute on function public.import_collection(uuid,jsonb) from public, anon;
grant execute on function public.import_collection(uuid,jsonb) to authenticated;
