-- Progress is derived from active books. Only the annual target is stored.
create table public.reading_goals (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 year integer not null check (year between 1 and 9999),
 target integer not null check (target > 0),
 primary key(user_id, year)
);
alter table public.reading_goals enable row level security;
revoke all on public.reading_goals from public, anon, authenticated;
grant select, insert, update, delete on public.reading_goals to authenticated;
create policy own_reading_goals on public.reading_goals for all to authenticated
 using (user_id = (select auth.uid()))
 with check (user_id = (select auth.uid()));
