-- Shared token buckets keep concurrent workers within burst/refill limits.
create table public.metadata_provider_state (
 provider text primary key check(provider in ('hardcover','google')),
 tokens numeric not null check(tokens >= 0),
 last_refill timestamptz not null
);
alter table public.metadata_provider_state enable row level security;
revoke all on public.metadata_provider_state from public,anon,authenticated;
create or replace function public.consume_metadata_provider_budget(provider_name text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare minute_count integer; day_count integer; available numeric; capacity integer; refill_rate numeric; current_time_utc timestamptz;
begin
 if provider_name not in ('hardcover','google') then return false; end if;
 -- Serializes competing workers without a user-controlled lock key.
 perform pg_advisory_xact_lock(170003, case when provider_name = 'hardcover' then 1 else 2 end);
 current_time_utc := clock_timestamp();
 delete from public.metadata_provider_requests where provider = provider_name and requested_at < current_time_utc - interval '24 hours';
 select count(*) filter(where requested_at > current_time_utc - interval '1 minute'),count(*)
 into minute_count,day_count from public.metadata_provider_requests where provider=provider_name;
 -- Below Hardcover Free daily/minute limits; Google console quotas may be lower.
 if minute_count >= (case when provider_name='hardcover' then 50 else 30 end)
 or day_count >= (case when provider_name='hardcover' then 4500 else 900 end) then return false; end if;
 capacity := case when provider_name='hardcover' then 8 else 4 end;
 refill_rate := case when provider_name='hardcover' then 50.0/60 else 30.0/60 end;
 insert into public.metadata_provider_state(provider,tokens,last_refill) values(provider_name,capacity,current_time_utc) on conflict do nothing;
 select least(capacity, tokens + greatest(0,extract(epoch from (current_time_utc-last_refill))) * refill_rate)
 into available from public.metadata_provider_state where provider=provider_name;
 if available < 1 then return false; end if;
 update public.metadata_provider_state set tokens=available-1,last_refill=current_time_utc where provider=provider_name;
 insert into public.metadata_provider_requests(provider,requested_at) values(provider_name,current_time_utc);
 return true;
end;
$$;
