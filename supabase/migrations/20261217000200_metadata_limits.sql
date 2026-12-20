-- Durable per-account budget shared across function workers; no search text stored.
create table public.metadata_lookup_limits (
 user_id uuid primary key references auth.users(id) on delete cascade,
 window_start timestamptz not null,
 requests integer not null
);
alter table public.metadata_lookup_limits enable row level security;
revoke all on public.metadata_lookup_limits from anon, authenticated;
create function public.consume_metadata_lookup() returns boolean
language plpgsql security definer set search_path = '' as $$
declare accepted boolean;
begin
 if auth.uid() is null then return false; end if;
 insert into public.metadata_lookup_limits as limits values(auth.uid(), now(), 1)
 on conflict(user_id) do update set
 requests = case when limits.window_start < now() - interval '1 minute' then 1 else limits.requests + 1 end,
 window_start = case when limits.window_start < now() - interval '1 minute' then now() else limits.window_start end
 where limits.requests < 10 or limits.window_start < now() - interval '1 minute'
 returning true into accepted;
 return coalesce(accepted, false);
end;
$$;
revoke all on function public.consume_metadata_lookup() from public, anon;
grant execute on function public.consume_metadata_lookup() to authenticated;
