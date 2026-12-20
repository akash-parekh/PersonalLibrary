-- Reject malformed provenance including JSON nulls; timestamp quota reservations after lock.
alter table public.books drop constraint books_metadata_shape;
alter table public.books add constraint books_metadata_shape check (
 metadata is null or coalesce((
 jsonb_typeof(metadata) = 'object' and
 metadata ?& array['source','id','url','retrievedAt','title','author','isbn','totalPages','genre','series'] and
 jsonb_typeof(metadata->'source') = 'string' and
 jsonb_typeof(metadata->'id') = 'string' and
 jsonb_typeof(metadata->'url') = 'string' and
 jsonb_typeof(metadata->'retrievedAt') = 'string' and
 jsonb_typeof(metadata->'title') = 'string' and
 jsonb_typeof(metadata->'author') = 'string' and
 jsonb_typeof(metadata->'isbn') = 'string' and
 jsonb_typeof(metadata->'totalPages') = 'string' and
 jsonb_typeof(metadata->'genre') = 'string' and
 jsonb_typeof(metadata->'series') = 'string' and
 metadata->>'source' in ('Hardcover','Google Books') and
 length(metadata->>'id') between 1 and 500 and
 metadata->>'retrievedAt' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z$' and
 length(metadata::text) < 12000 and
 case when metadata->>'source' = 'Google Books'
 then metadata->>'id' ~ '^[A-Za-z0-9_-]+$' and metadata->>'url' = 'https://books.google.com/books?id=' || (metadata->>'id')
 else metadata->>'id' ~ '^[0-9]+$' and metadata->>'url' ~ '^https://hardcover[.]app/books/[0-9]+/editions$' end
 ), false));
create or replace function public.consume_metadata_provider_budget(provider_name text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare minute_count integer; day_count integer; current_time_utc timestamptz;
begin
 if provider_name not in ('hardcover','google') then return false; end if;
 -- Serializes competing workers without a user-controlled lock key.
 perform pg_advisory_xact_lock(170003, case when provider_name = 'hardcover' then 1 else 2 end);
 current_time_utc := clock_timestamp();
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
