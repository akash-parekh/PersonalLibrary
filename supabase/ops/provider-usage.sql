-- Run as an administrator. Counts reserved provider calls, including failed attempts.
-- Keep these limits aligned with 20261217000500_provider_bursts.sql.
with budgets(provider, minute_limit, day_limit) as (
  values ('hardcover', 50, 4500), ('google', 30, 900)
), usage_counts as (
  select provider, minute_limit, day_limit,
    count(requested_at) filter (where requested_at > now() - interval '1 minute') as last_minute,
    count(requested_at) as last_day
  from budgets left join (
    select provider, requested_at from public.metadata_provider_requests
    where requested_at >= now() - interval '24 hours'
  ) recent using (provider)
  group by provider, minute_limit, day_limit
)
select provider, last_minute, minute_limit, last_day, day_limit,
  case when last_minute >= minute_limit or last_day >= day_limit then 'limit reached'
       when last_minute >= minute_limit * 0.8 or last_day >= day_limit * 0.8 then 'warning'
       else 'ok' end as status
from usage_counts order by provider;
