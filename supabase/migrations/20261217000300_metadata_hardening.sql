-- Equivalent ISBNs identify one logical edition. Never silently merge existing rows.
create function public.isbn_identity(value text) returns text
language plpgsql immutable strict set search_path = '' as $$
declare base text; total integer := 0;
begin
 if length(value) <> 10 then return value; end if;
 base := '978' || substr(value, 1, 9);
 for i in 1..12 loop
 total := total + substr(base, i, 1)::integer * case when i % 2 = 0 then 3 else 1 end;
 end loop;
 return base || ((10 - total % 10) % 10)::text;
end;
$$;
-- Migration aborts transactionally on pre-existing equivalents; user data is untouched.
create unique index books_user_isbn_identity on public.books(user_id, public.isbn_identity(isbn)) where isbn is not null;
alter table public.books add column metadata jsonb;
alter table public.books add constraint books_metadata_shape check (
 metadata is null or (
 jsonb_typeof(metadata) = 'object' and
 metadata ?& array['source','id','url','retrievedAt','title','author','isbn','totalPages','genre','series'] and
 metadata->>'source' in ('Hardcover','Google Books') and
 length(metadata->>'id') between 1 and 500 and
 length(metadata::text) < 12000 and
 case when metadata->>'source' = 'Google Books'
 then metadata->>'url' = 'https://books.google.com/books?id=' || (metadata->>'id')
 else metadata->>'url' ~ '^https://hardcover[.]app/books/[0-9]+/editions$' end
 ));

-- Rolling provider budgets count every outbound request, including failed requests.
create table public.metadata_provider_requests (
 id bigint generated always as identity primary key,
 provider text not null check(provider in ('hardcover','google')),
 requested_at timestamptz not null default clock_timestamp()
);
create index metadata_provider_requests_time on public.metadata_provider_requests(provider, requested_at);
alter table public.metadata_provider_requests enable row level security;
revoke all on public.metadata_provider_requests from public, anon, authenticated;
create function public.consume_metadata_provider_budget(provider_name text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare minute_count integer; day_count integer; current_time_utc timestamptz := clock_timestamp();
begin
 if provider_name not in ('hardcover','google') then return false; end if;
 -- Serializes competing workers without a user-controlled lock key.
 perform pg_advisory_xact_lock(170003, case when provider_name = 'hardcover' then 1 else 2 end);
 delete from public.metadata_provider_requests where provider = provider_name and requested_at < current_time_utc - interval '24 hours';
 select count(*) filter(where requested_at > current_time_utc - interval '1 minute'),count(*)
 into minute_count,day_count from public.metadata_provider_requests where provider=provider_name;
 -- Conservative application-wide ceilings; Google console quotas may be lower.
 if minute_count >= (case when provider_name='hardcover' then 50 else 30 end)
 or day_count >= (case when provider_name='hardcover' then 10000 else 900 end) then return false; end if;
 insert into public.metadata_provider_requests(provider,requested_at) values(provider_name,current_time_utc);
 return true;
end;
$$;
revoke all on function public.consume_metadata_provider_budget(text) from public, anon, authenticated;
grant execute on function public.consume_metadata_provider_budget(text) to service_role;
