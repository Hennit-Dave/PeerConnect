-- PRD §11, §15. Proves N-14, N-11, N-04, N-05, N-01, L-13, DB-05, DB-06, DB-17, DB-18, DB-S03 for
-- ratings: only a participant of a completed booking rates, only the other participant, once,
-- and the public average and count come from the table. A block changes nothing here.
begin;
select plan(55);

-- Ids: e0xx users, e1xx requests, e2xx bookings.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000e001', 'fixture-rate-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e002', 'fixture-rate-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e003', 'fixture-rate-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e004', 'fixture-rate-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e005', 'fixture-rate-ineligible@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e006', 'fixture-rate-second-student@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e007', 'fixture-rate-blocked-student@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true
 where id in ('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002',
              '00000000-0000-0000-0000-00000000e003', '00000000-0000-0000-0000-00000000e004',
              '00000000-0000-0000-0000-00000000e006', '00000000-0000-0000-0000-00000000e007');
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000e004';

-- The requester of each booking. The tutor is always e002.
create temporary table fixture_bookings (n integer, requester uuid, status public.booking_status);
insert into fixture_bookings values
  (1, '00000000-0000-0000-0000-00000000e001', 'completed'),
  (2, '00000000-0000-0000-0000-00000000e001', 'confirmed'),
  (3, '00000000-0000-0000-0000-00000000e001', 'cancelled'),
  (4, '00000000-0000-0000-0000-00000000e001', 'no_show'),
  (5, '00000000-0000-0000-0000-00000000e004', 'completed'),
  (6, '00000000-0000-0000-0000-00000000e005', 'completed'),
  (7, '00000000-0000-0000-0000-00000000e006', 'completed'),
  (8, '00000000-0000-0000-0000-00000000e007', 'completed');

insert into public.requests (id, requester_id, description, status)
select ('00000000-0000-0000-0000-00000000e1' || lpad(n::text, 2, '0'))::uuid,
       requester, 'Rate ' || n, 'claimed'
  from fixture_bookings;

insert into public.bookings
  (id, request_id, requester_id, tutor_id, status, scheduled_start_utc, scheduled_end_utc)
select ('00000000-0000-0000-0000-00000000e2' || lpad(n::text, 2, '0'))::uuid,
       ('00000000-0000-0000-0000-00000000e1' || lpad(n::text, 2, '0'))::uuid,
       requester, '00000000-0000-0000-0000-00000000e002', status,
       now() - interval '3 hours', now() - interval '2 hours'
  from fixture_bookings;

-- The tutor has blocked the student of booking 08.
insert into public.blocks (blocker_id, blocked_id) values
  ('00000000-0000-0000-0000-00000000e002', '00000000-0000-0000-0000-00000000e007');

-- Shape and privileges.
select ok(
  (select relrowsecurity from pg_class where oid = 'public.ratings'::regclass),
  'n05_rls_enabled: RLS is on'
);
select columns_are(
  'public', 'ratings',
  array['id', 'booking_id', 'rater_id', 'ratee_id', 'stars', 'comment', 'created_at'],
  'l10_columns: exactly the PRD columns'
);
select col_is_unique(
  'public', 'ratings', array['booking_id', 'rater_id'],
  'l13_unique: one rating per booking and rater'
);
select is(
  (select count(*) from pg_constraint
    where conrelid = 'public.ratings'::regclass and contype = 'f' and confdeltype = 'r'),
  3::bigint,
  'db18_restrict: all three foreign keys are ON DELETE RESTRICT'
);
select results_eq(
  $$select policyname::text collate "default", cmd collate "default", roles::text collate "default" from pg_policies
     where schemaname = 'public' and tablename = 'ratings' order by policyname$$,
  $$values ('ratings_insert_participant', 'INSERT', '{authenticated}'),
           ('ratings_select_participant', 'SELECT', '{authenticated}')$$,
  'db05_policies: one insert and one select policy, for authenticated only'
);
select ok(
  not has_table_privilege('authenticated', 'public.ratings', 'update')
  and not has_any_column_privilege('authenticated', 'public.ratings', 'update')
  and not has_table_privilege('authenticated', 'public.ratings', 'delete')
  and not has_table_privilege('authenticated', 'public.ratings', 'truncate'),
  'db06_no_update_delete: authenticated holds no update, delete or truncate right'
);
select ok(
  not has_any_column_privilege('anon', 'public.ratings', 'select')
  and not has_any_column_privilege('anon', 'public.ratings', 'insert')
  and not has_any_column_privilege('anon', 'public.ratings', 'update')
  and not has_table_privilege('anon', 'public.ratings', 'delete'),
  'db02_anon: anon holds no right'
);
select is(
  (select count(*) from pg_proc p
    where p.oid in ('private.recalculate_profile_rating()'::regprocedure,
                    'private.notify_rating_received()'::regprocedure)
      and p.prosecdef
      and p.proconfig = array['search_path=public, pg_temp']
      and not has_function_privilege('anon', p.oid, 'execute')
      and not has_function_privilege('authenticated', p.oid, 'execute')),
  2::bigint,
  'db12_definer: both trigger functions are definer, with a fixed search_path and no client grant'
);

-- Signed out.
set local role anon;
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002', 5)$$,
  '42501', null, 'anon_insert: a signed-out visitor cannot rate'
);
select throws_ok(
  $$select id from public.ratings$$,
  '42501', null, 'anon_select: a signed-out visitor cannot read ratings'
);
reset role;

-- The requester: bad values on the completed booking.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002', 0)$$,
  '23514', null, 'n14_stars_0: 0 stars is refused'
);
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002', 6)$$,
  '23514', null, 'n14_stars_6: 6 stars is refused'
);
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002', null)$$,
  '23502', null, 'n14_stars_null: a rating without stars is refused'
);
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars, comment)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002', 5, E' \n\t ')$$,
  '23514', null, 'db17_comment_blank: a blank comment is refused'
);
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars, comment)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002', 5, '')$$,
  '23514', null, 'db17_comment_empty: an empty comment is refused'
);
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars, comment)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002', 5, repeat('a', 1001))$$,
  '23514', null, 'db17_comment_1001: a 1001-character comment is refused'
);

-- The requester: wrong booking state.
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e202', '00000000-0000-0000-0000-00000000e002', 5)$$,
  '42501', null, 'n14_confirmed: a confirmed booking cannot be rated'
);
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e203', '00000000-0000-0000-0000-00000000e002', 5)$$,
  '42501', null, 'n14_cancelled: a cancelled booking cannot be rated'
);
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e204', '00000000-0000-0000-0000-00000000e002', 5)$$,
  '42501', null, 'n14_no_show: a no_show booking cannot be rated'
);

-- The requester: wrong people.
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e001', 5)$$,
  '42501', null, 'n14_self: a participant cannot rate themselves'
);
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e003', 5)$$,
  '42501', null, 'n14_wrong_ratee: the ratee must be the other participant'
);
select throws_ok(
  $$insert into public.ratings (booking_id, rater_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002',
            '00000000-0000-0000-0000-00000000e001', 1)$$,
  '42501', null, 'sec02_forged_rater_grant: a client cannot send rater_id at all'
);
reset role;

-- The same forgery with the column grant in place, so the policy alone has to stop it.
grant insert (rater_id) on public.ratings to authenticated;
set local role authenticated;
select throws_ok(
  $$insert into public.ratings (booking_id, rater_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002',
            '00000000-0000-0000-0000-00000000e001', 1)$$,
  '42501', 'new row violates row-level security policy for table "ratings"',
  'sec02_forged_rater_policy: the policy refuses a forged rater_id too'
);
reset role;
revoke insert (rater_id) on public.ratings from authenticated;
select throws_ok(
  $$insert into public.ratings (booking_id, rater_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e001',
            '00000000-0000-0000-0000-00000000e001', 5)$$,
  '23514', null, 'n14_self_check: the table itself refuses rater = ratee'
);

-- Other people who may not rate.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e003","role":"authenticated"}';
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002', 1)$$,
  '42501', null, 'n14_stranger: someone outside the booking cannot rate'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e004","role":"authenticated"}';
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e205', '00000000-0000-0000-0000-00000000e002', 5)$$,
  '42501', null, 'n05_suspended: a suspended participant cannot rate'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e005","role":"authenticated"}';
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e206', '00000000-0000-0000-0000-00000000e002', 5)$$,
  '42501', null, 'n01_ineligible: age_eligibility_confirmed = false cannot rate'
);
reset role;

select is(
  (select count(*) from public.ratings where booking_id::text like '%e2__'),
  0::bigint, 'refused_rows: no refused rating left a row'
);
select is(
  (select count(*) from public.notifications
    where type = 'rating_received' and user_id::text like '00000000-0000-0000-0000-00000000e0%'),
  0::bigint, 'refused_notices: no refused rating left a notification'
);
select results_eq(
  $$select avg_rating, rating_count from public.profiles
     where id = '00000000-0000-0000-0000-00000000e002'$$,
  $$values (null::numeric, 0)$$,
  'before: the tutor has no average and a count of 0'
);

-- Both participants rate once.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select lives_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars, comment)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002', 5, repeat('a', 1000))$$,
  'n14_requester: the requester rates the tutor, with a 1000-character comment'
);
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e002', 1)$$,
  '23505', null, 'n14_duplicate: a second rating of the same booking is refused'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e002","role":"authenticated"}';
select lives_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e001', 1)$$,
  'n14_tutor: the tutor rates the requester, 1 star and no comment'
);
reset role;

select is(
  (select rater_id from public.ratings
    where booking_id = '00000000-0000-0000-0000-00000000e201'
      and ratee_id = '00000000-0000-0000-0000-00000000e002'),
  '00000000-0000-0000-0000-00000000e001'::uuid,
  'sec02_rater_from_session: rater_id came from the session'
);
select results_eq(
  $$select avg_rating, rating_count from public.profiles
     where id = '00000000-0000-0000-0000-00000000e002'$$,
  $$values (5.00::numeric, 1)$$,
  'n14_first: the tutor now has 5.00 from 1 rating'
);
select results_eq(
  $$select avg_rating, rating_count from public.profiles
     where id = '00000000-0000-0000-0000-00000000e001'$$,
  $$values (1.00::numeric, 1)$$,
  'n14_both_sides: the requester has 1.00 from 1 rating'
);

-- A stale stored total is replaced, not added to (DB-S03).
update public.profiles set avg_rating = 1.11, rating_count = 40
 where id = '00000000-0000-0000-0000-00000000e002';

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e006","role":"authenticated"}';
select lives_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e207', '00000000-0000-0000-0000-00000000e002', 4)$$,
  'n14_second_student: another student rates the tutor'
);
reset role;
select results_eq(
  $$select avg_rating, rating_count from public.profiles
     where id = '00000000-0000-0000-0000-00000000e002'$$,
  $$values (4.50::numeric, 2)$$,
  'dbs03_from_table: the average and count are recounted from the table'
);

-- Across a block, in the direction that would reveal it.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e007","role":"authenticated"}';
select lives_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e208', '00000000-0000-0000-0000-00000000e002', 4)$$,
  'block_blocked_side: the blocked student can still rate the tutor'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e002","role":"authenticated"}';
select lives_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000e208', '00000000-0000-0000-0000-00000000e007', 3)$$,
  'block_blocker_side: the tutor who blocked can still rate the student'
);
reset role;
select results_eq(
  $$select avg_rating, rating_count from public.profiles
     where id = '00000000-0000-0000-0000-00000000e002'$$,
  $$values (4.33::numeric, 3)$$,
  'dbs03_rounded: 5, 4 and 4 give 4.33 from 3 ratings'
);

-- Notifications: one per rating, for the ratee, ids only.
select results_eq(
  $$select user_id::text, payload from public.notifications
     where type = 'rating_received' and user_id::text like '00000000-0000-0000-0000-00000000e0%'
     order by user_id, payload ->> 'booking_id'$$,
  $$values
    ('00000000-0000-0000-0000-00000000e001', '{"booking_id":"00000000-0000-0000-0000-00000000e201"}'::jsonb),
    ('00000000-0000-0000-0000-00000000e002', '{"booking_id":"00000000-0000-0000-0000-00000000e201"}'::jsonb),
    ('00000000-0000-0000-0000-00000000e002', '{"booking_id":"00000000-0000-0000-0000-00000000e207"}'::jsonb),
    ('00000000-0000-0000-0000-00000000e002', '{"booking_id":"00000000-0000-0000-0000-00000000e208"}'::jsonb),
    ('00000000-0000-0000-0000-00000000e007', '{"booking_id":"00000000-0000-0000-0000-00000000e208"}'::jsonb)$$,
  'db17_notices: one rating_received per rating, for the ratee, with the booking id only'
);

-- Reads (N-11).
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select results_eq(
  $$select booking_id::text, stars::integer from public.ratings order by stars$$,
  $$values ('00000000-0000-0000-0000-00000000e201', 1), ('00000000-0000-0000-0000-00000000e201', 5)$$,
  'n11_requester_reads: a participant reads both rows of their booking and no other row'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e002","role":"authenticated"}';
select is(
  (select count(*) from public.ratings where booking_id = '00000000-0000-0000-0000-00000000e201'),
  2::bigint, 'n11_tutor_reads: the other participant reads both rows too'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e003","role":"authenticated"}';
select is_empty(
  $$select id from public.ratings$$,
  'n11_stranger_reads: someone outside the booking reads no rating row'
);
select results_eq(
  $$select avg_rating, rating_count from public.profiles
     where id = '00000000-0000-0000-0000-00000000e002'$$,
  $$values (4.33::numeric, 3)$$,
  'n11_aggregate_public: a stranger still reads the average and the count'
);
reset role;
set local role authenticated;
set local request.jwt.claims to '{"role":"authenticated"}';
select is_empty(
  $$select id from public.ratings$$,
  'n11_no_user: a token without a user reads no rating row'
);
reset role;

-- A participant suspended after rating loses the read as well.
update public.profiles set is_suspended = true where id = '00000000-0000-0000-0000-00000000e006';
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e006","role":"authenticated"}';
select is_empty(
  $$select id from public.ratings$$,
  'n05_suspended_reads: a suspended rater reads no rating row, not even their own'
);

-- No edits, no deletes, and no direct write of the aggregate.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select throws_ok(
  $$update public.ratings set stars = 5 where booking_id = '00000000-0000-0000-0000-00000000e201'$$,
  '42501', null, 'db05_update: a rating cannot be edited'
);
select throws_ok(
  $$delete from public.ratings where booking_id = '00000000-0000-0000-0000-00000000e201'$$,
  '42501', null, 'db06_delete: a rating cannot be deleted'
);
select throws_ok(
  $$update public.profiles set avg_rating = 5 where id = '00000000-0000-0000-0000-00000000e001'$$,
  '42501', null, 'n04_avg_rating: a client cannot write avg_rating'
);
select throws_ok(
  $$update public.profiles set rating_count = 99 where id = '00000000-0000-0000-0000-00000000e001'$$,
  '42501', null, 'n04_rating_count: a client cannot write rating_count'
);
set local role anon;
select throws_ok(
  $$update public.ratings set stars = 5$$,
  '42501', null, 'anon_update: a signed-out visitor cannot edit ratings'
);
select throws_ok(
  $$delete from public.ratings$$,
  '42501', null, 'anon_delete: a signed-out visitor cannot delete ratings'
);
reset role;

-- Evidence survives: the booking and the people behind a rating cannot be removed (DB-18).
select throws_ok(
  $$delete from public.bookings where id = '00000000-0000-0000-0000-00000000e201'$$,
  '23503', null, 'db18_booking: deleting a rated booking is refused'
);

select * from finish();
rollback;
