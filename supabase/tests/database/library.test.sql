begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(22);
insert into auth.users(id) values
('00000000-0000-0000-0000-000000000001'),
('00000000-0000-0000-0000-000000000002');
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
select is((select count(*)::integer from public.books), 0, 'new library is empty');
select lives_ok($$insert into public.books(title, isbn) values (' First book ', '978-0-306-40615-7')$$, 'owner can insert');
select is((select isbn from public.books), '9780306406157', 'ISBN normalized');
select throws_ok($$insert into public.books(title, user_id) values ('Spoof', '00000000-0000-0000-0000-000000000002')$$, '42501', null, 'cannot insert for another user');
select throws_ok($$insert into public.books(title, isbn) values ('Duplicate', '9780306406157')$$, '23505', null, 'duplicate ISBN rejected');
select throws_ok($$insert into public.books(title, progress, progress_unit) values ('Invalid', 101, 'percent')$$, '23514', null, 'invalid progress rejected');
select throws_ok($$insert into public.books(title, isbn) values ('Invalid ISBN', '9780306406158')$$, '23514', null, 'checksum enforced');
update public.books set notes = 'Private';
select is((select version::integer from public.books), 2, 'update increments version');
select throws_ok($$insert into public.books(title) values ('  ')$$, '23514', null, 'blank title rejected');
select throws_ok($$insert into public.books(title, started, finished) values ('Dates', '2026-12-17', '2026-12-16')$$, '23514', null, 'reversed dates rejected');
select throws_ok($$insert into public.books(title, rating) values ('Rating', 6)$$, '23514', null, 'out-of-range rating rejected');
select throws_ok($$insert into public.books(title, progress, total_pages) values ('Pages', 11, 10)$$, '23514', null, 'page progress bounded by total');
select lives_ok($$insert into public.books(title, author) values (' Second book ', ' Author ')$$, 'owner can add another book');
select throws_ok($$insert into public.books(title, author) values ('second BOOK', 'author')$$, '23505', null, 'title-author duplicate rejected');
select lives_ok($$update public.books set archived_at = now() where title = 'Second book'$$, 'owner can archive');
select is((select count(*)::integer from public.books where archived_at is not null), 1, 'archived record retained');
select lives_ok($$update public.books set archived_at = null where title = 'Second book'$$, 'owner can restore');
with removed as (delete from public.books where title = 'Second book' returning id)
select is(count(*)::integer, 1, 'owner can delete') from removed;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000002';
select is((select count(*)::integer from public.books), 0, 'other user cannot read');
with changed as (update public.books set notes = 'Attack' returning id)
select is(count(*)::integer, 0, 'other user cannot update') from changed;
with removed as (delete from public.books returning id)
select is(count(*)::integer, 0, 'other user cannot delete') from removed;
set local role anon;
select throws_ok($$select * from public.books$$, '42501', null, 'anonymous reads denied');
reset role;
select * from finish();
rollback;
