-- PRD §11. Proves N-04, N-14, DB-06, DB-12 and DB-S03 after a rating is edited or removed by hand:
-- the average and count follow, always from the table, and clients gain no new right.
begin;
select plan(22);

-- Ids: b0xx users, b1xx requests, b2xx bookings. The tutor is b001, the students b002 to b004.
insert into auth.users (id, email)
select ('00000000-0000-0000-0000-00000000b00' || n)::uuid, 'fixture-recalc-' || n || '@pgtap.invalid'
  from generate_series(1, 5) as n;
update public.profiles set age_eligibility_confirmed = true
 where id::text like '00000000-0000-0000-0000-00000000b00%';

insert into public.requests (id, requester_id, description, status)
select ('00000000-0000-0000-0000-00000000b10' || n)::uuid,
       ('00000000-0000-0000-0000-00000000b00' || n)::uuid, 'Recalc ' || n, 'claimed'
  from generate_series(2, 4) as n;
insert into public.bookings
  (id, request_id, requester_id, tutor_id, status, scheduled_start_utc, scheduled_end_utc)
select ('00000000-0000-0000-0000-00000000b20' || n)::uuid,
       ('00000000-0000-0000-0000-00000000b10' || n)::uuid,
       ('00000000-0000-0000-0000-00000000b00' || n)::uuid,
       '00000000-0000-0000-0000-00000000b001', 'completed',
       now() - interval '3 hours', now() - interval '2 hours'
  from generate_series(2, 4) as n;

-- Shape.
select has_trigger('public', 'ratings', 'ratings_after_insert_recalculate', 'trigger_insert: still there');
select has_trigger('public', 'ratings', 'ratings_after_update_recalculate', 'trigger_update: added');
select has_trigger('public', 'ratings', 'ratings_after_delete_recalculate', 'trigger_delete: added');
select is(
  (select count(distinct tgfoid) from pg_trigger
    where tgrelid = 'public.ratings'::regclass and tgname like '%_recalculate'),
  1::bigint, 'c08_one_function: all three triggers call the same function'
);
select ok(
  (select p.prosecdef and p.proconfig = array['search_path=public, pg_temp']
     from pg_proc p where p.oid = 'private.recalculate_rating_totals(uuid)'::regprocedure)
  and not has_function_privilege('anon', 'private.recalculate_rating_totals(uuid)', 'execute')
  and not has_function_privilege('authenticated', 'private.recalculate_rating_totals(uuid)', 'execute'),
  'db12_definer: the shared function is definer, with a fixed search_path and no client grant'
);

-- What a brand-new profile holds, to compare with at the end.
create temporary table new_profile as
  select avg_rating, rating_count from public.profiles
   where id = '00000000-0000-0000-0000-00000000b005';

-- Three ratings of the tutor: 5, 4 and 4.
insert into public.ratings (booking_id, rater_id, ratee_id, stars)
select ('00000000-0000-0000-0000-00000000b20' || n)::uuid,
       ('00000000-0000-0000-0000-00000000b00' || n)::uuid,
       '00000000-0000-0000-0000-00000000b001',
       case n when 2 then 5 else 4 end
  from generate_series(2, 4) as n;

create function pg_temp.totals(p_last text)
returns text
language sql
as $$
  select coalesce(avg_rating::text, 'none') || ' from ' || rating_count
    from public.profiles where id = ('00000000-0000-0000-0000-00000000b00' || p_last)::uuid;
$$;

select is(pg_temp.totals('1'), '4.33 from 3', 'insert: 5, 4 and 4 give 4.33 from 3');

-- Edits.
update public.ratings set stars = 1 where booking_id = '00000000-0000-0000-0000-00000000b202';
select is(pg_temp.totals('1'), '3.00 from 3', 'update_stars: 1, 4 and 4 give 3.00 from 3');

update public.ratings set stars = 2 where booking_id = '00000000-0000-0000-0000-00000000b202';
select is(pg_temp.totals('1'), '3.33 from 3', 'update_rounded: 2, 4 and 4 give 3.33, two decimals');

-- A stale stored total is replaced, not adjusted.
update public.profiles set avg_rating = 1.11, rating_count = 40
 where id = '00000000-0000-0000-0000-00000000b001';
update public.ratings set comment = 'Edited words'
 where booking_id = '00000000-0000-0000-0000-00000000b202';
select is(pg_temp.totals('1'), '1.11 from 40', 'update_comment: a comment edit recalculates nothing');
update public.ratings set stars = 5 where booking_id = '00000000-0000-0000-0000-00000000b202';
select is(pg_temp.totals('1'), '4.33 from 3', 'update_from_table: the total is recounted from the table');

-- The ratee changes: both people are recalculated.
update public.ratings set ratee_id = '00000000-0000-0000-0000-00000000b005'
 where booking_id = '00000000-0000-0000-0000-00000000b202';
select is(pg_temp.totals('1'), '4.00 from 2', 'update_ratee_old: the old ratee loses the rating');
select is(pg_temp.totals('5'), '5.00 from 1', 'update_ratee_new: the new ratee gains it');

-- Several rows in one statement, with the ratee and the stars both changing.
update public.ratings set ratee_id = '00000000-0000-0000-0000-00000000b001', stars = 1
 where ratee_id = '00000000-0000-0000-0000-00000000b005';
select is(pg_temp.totals('1'), '3.00 from 3', 'update_both: the rating is back with 1 star');
select is(pg_temp.totals('5'), 'none from 0', 'update_both_old: the other person has none again');

-- Deletes, down to the last one.
delete from public.ratings where booking_id = '00000000-0000-0000-0000-00000000b202';
select is(pg_temp.totals('1'), '4.00 from 2', 'delete_one: the rest are counted');
delete from public.ratings where ratee_id = '00000000-0000-0000-0000-00000000b001';
select results_eq(
  $$select avg_rating, rating_count from public.profiles
     where id = '00000000-0000-0000-0000-00000000b001'$$,
  $$select avg_rating, rating_count from new_profile$$,
  'delete_last: the profile is the same as a brand-new one'
);
select is(pg_temp.totals('1'), 'none from 0', 'delete_last_values: no average and a count of 0');

-- Clients still change neither the ratings nor the totals.
insert into public.ratings (booking_id, rater_id, ratee_id, stars) values
  ('00000000-0000-0000-0000-00000000b202', '00000000-0000-0000-0000-00000000b002',
   '00000000-0000-0000-0000-00000000b001', 2);
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000b001","role":"authenticated"}';
select throws_ok(
  $$update public.ratings set stars = 5$$,
  '42501', null, 'db05_update: a client cannot edit a rating'
);
select throws_ok(
  $$delete from public.ratings$$,
  '42501', null, 'db06_delete: a client cannot delete a rating'
);
select throws_ok(
  $$update public.profiles set avg_rating = 5 where id = '00000000-0000-0000-0000-00000000b001'$$,
  '42501', null, 'n04_avg_rating: a client cannot write avg_rating'
);
select throws_ok(
  $$update public.profiles set rating_count = 99 where id = '00000000-0000-0000-0000-00000000b001'$$,
  '42501', null, 'n04_rating_count: a client cannot write rating_count'
);
select throws_ok(
  $$select private.recalculate_rating_totals('00000000-0000-0000-0000-00000000b001')$$,
  '42501', null, 'db12_call: a client cannot call the shared function'
);
reset role;

select * from finish();
rollback;
