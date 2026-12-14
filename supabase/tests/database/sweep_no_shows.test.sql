-- PRD §10. Proves N-10, R-01, R-05, DB-12 for public.sweep_no_shows: only a confirmed booking
-- whose end is more than 1 hour past becomes no_show, nothing else changes, and nothing else in
-- the database can set that status. Later behaviour follows N-12, N-14, N-15 and R-06.
begin;
select plan(39);

-- Ids: d0xx users, d1xx requests, d2xx bookings, d3xx slots, d4xx messages.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000d001', 'fixture-sweep-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000d002', 'fixture-sweep-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000d003', 'fixture-sweep-suspended@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true
 where id in ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000d002',
              '00000000-0000-0000-0000-00000000d003');
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000d003';

-- ends_ago is how long ago the one-hour session ended. NULL means no time was ever picked.
create temporary table fixture_bookings (
  n integer, status public.booking_status, ends_ago interval, expected text, requester uuid
    default '00000000-0000-0000-0000-00000000d001'
);
insert into fixture_bookings (n, status, ends_ago, expected) values
  (1, 'confirmed', '61 minutes', 'no_show'),
  (2, 'confirmed', '3 days', 'no_show'),
  (3, 'confirmed', '59 minutes', 'confirmed'),
  (4, 'confirmed', '60 minutes', 'confirmed'),
  (5, 'confirmed', '-30 minutes', 'confirmed'),
  (6, 'confirmed', '-1 day', 'confirmed'),
  (7, 'confirmed', null, 'confirmed'),
  (8, 'completed', '3 days', 'completed'),
  (9, 'cancelled', '3 days', 'cancelled'),
  (10, 'no_show', '3 days', 'no_show'),
  (11, 'cancelled', null, 'cancelled'),
  (12, 'confirmed', '2 hours', 'completed'),
  (13, 'confirmed', '-1 day', 'cancelled');
-- 14: the sweep does not look at who the participants are.
insert into fixture_bookings values
  (14, 'confirmed', '2 hours', 'no_show', '00000000-0000-0000-0000-00000000d003');

create function pg_temp.booking_id(p_n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-00000000d2' || lpad(p_n::text, 2, '0'))::uuid;
$$;
create function pg_temp.fixture_statuses() returns text language sql stable as $$
  select string_agg(f.n || ':' || b.status, ' ' order by f.n)
    from fixture_bookings f
    join public.bookings b on b.id = pg_temp.booking_id(f.n);
$$;

insert into public.requests (id, requester_id, description, status)
select ('00000000-0000-0000-0000-00000000d1' || lpad(n::text, 2, '0'))::uuid,
       requester, 'Sweep ' || n, 'claimed'
  from fixture_bookings;

insert into public.bookings
  (id, request_id, requester_id, tutor_id, status, scheduled_start_utc, scheduled_end_utc,
   reschedule_count, daily_room_url, created_at)
select pg_temp.booking_id(n),
       ('00000000-0000-0000-0000-00000000d1' || lpad(n::text, 2, '0'))::uuid,
       requester, '00000000-0000-0000-0000-00000000d002', status,
       now() - ends_ago - interval '1 hour', now() - ends_ago,
       case when n = 1 then 2 else 0 end,
       case when ends_ago is not null then 'https://example.test/room' end,
       now() - interval '60 days'
  from fixture_bookings;

insert into public.availability_slots (id, tutor_id, start_utc, end_utc, is_booked)
select '00000000-0000-0000-0000-00000000d301', tutor_id, scheduled_start_utc, scheduled_end_utc, true
  from public.bookings where id = pg_temp.booking_id(1);

insert into public.messages (id, booking_id, sender_id, content) values
  ('00000000-0000-0000-0000-00000000d401', pg_temp.booking_id(1),
   '00000000-0000-0000-0000-00000000d002', 'See you soon');
insert into public.ratings (booking_id, rater_id, ratee_id, stars) values
  (pg_temp.booking_id(8), '00000000-0000-0000-0000-00000000d001',
   '00000000-0000-0000-0000-00000000d002', 4);

-- Rights.
select is(
  (select array_agg(r order by r) from unnest(array['public', 'anon', 'authenticated', 'service_role']) r
    where has_function_privilege(r, 'public.sweep_no_shows()', 'execute')),
  array['service_role'], 'db12_rights: of the four API roles, only service_role can execute it'
);
select ok(
  (select p.prosecdef and p.proconfig = array['search_path=public, pg_temp']
     from pg_proc p where p.oid = 'public.sweep_no_shows()'::regprocedure),
  'db12_definer: security definer with a fixed search_path'
);
set local role anon;
select throws_ok(
  $$select public.sweep_no_shows()$$, '42501', null, 'n10_anon: a signed-out visitor cannot run it'
);
reset role;

-- A participant cannot set the status, in any way.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d001","role":"authenticated"}';
select throws_ok(
  $$select public.sweep_no_shows()$$, '42501', null, 'n10_signed_in: a signed-in user cannot run it'
);
select throws_ok(
  $$update public.bookings set status = 'no_show'
     where id = '00000000-0000-0000-0000-00000000d201'$$,
  '42501', null, 'n10_update: a participant cannot update their own booking'
);
select throws_ok(
  $$insert into public.bookings (request_id, requester_id, tutor_id, status)
    values ('00000000-0000-0000-0000-00000000d101', '00000000-0000-0000-0000-00000000d001',
            '00000000-0000-0000-0000-00000000d002', 'no_show')$$,
  '42501', null, 'n10_insert: a participant cannot insert a booking'
);
reset role;
select ok(
  not has_any_column_privilege('authenticated', 'public.bookings', 'update')
  and not has_any_column_privilege('authenticated', 'public.bookings', 'insert')
  and not has_any_column_privilege('anon', 'public.bookings', 'update')
  and not has_any_column_privilege('anon', 'public.bookings', 'insert'),
  'n10_no_grant: no client role holds a write right on any bookings column'
);

-- No other function may even name the value, so any new writer fails here.
select results_eq(
  $$select (n.nspname::text || '.' || p.proname::text) collate "default"
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'private')
       and p.prokind in ('f', 'p')
       and pg_get_functiondef(p.oid) ~ '\mno_show\M'$$,
  $$values ('public.sweep_no_shows')$$,
  'n10_only_writer: sweep_no_shows is the only function that names no_show'
);
select is_empty(
  $$select jobname from cron.job where command ~ '\mno_show\M'$$,
  'n10_no_job: no scheduled command sets the status directly'
);

-- complete_booking and cancel_booking that run before the sweep.
set local role authenticated;
select lives_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000d212')$$,
  'r06_complete_first: a late complete_booking before the sweep is accepted'
);
select lives_ok(
  $$select public.cancel_booking('00000000-0000-0000-0000-00000000d213')$$,
  'r02_cancel_first: an upcoming booking is cancelled'
);
reset role;
select is(
  pg_temp.fixture_statuses(),
  '1:confirmed 2:confirmed 3:confirmed 4:confirmed 5:confirmed 6:confirmed 7:confirmed '
  || '8:completed 9:cancelled 10:no_show 11:cancelled 12:completed 13:cancelled 14:confirmed',
  'n10_not_by_users: complete_booking and cancel_booking never produce no_show'
);

-- Everything the sweep must leave alone, for every row in the database.
create temporary table bookings_before as select * from public.bookings;
create temporary view everything_else as
  select 'booking' as kind, b.id::text as id, to_jsonb(b) - 'status' as held from public.bookings b
  union all select 'request', r.id::text, to_jsonb(r) from public.requests r
  union all select 'slot', s.id::text, to_jsonb(s) from public.availability_slots s
  union all select 'rating', r.id::text, to_jsonb(r) from public.ratings r
  union all select 'profile', p.id::text, to_jsonb(p) from public.profiles p
  union all select 'notification', n.id::text, to_jsonb(n) from public.notifications n
  union all select 'message', m.id::text, to_jsonb(m) from public.messages m
  union all select 'report', r.id::text, to_jsonb(r) from public.reports r
  union all select 'http', q.id::text, to_jsonb(q) from net.http_request_queue q;
create temporary table everything_before as select * from everything_else;

-- Other overdue bookings may already exist locally, so the count is taken from the table.
set local role service_role;
create temporary table first_run as select public.sweep_no_shows() as swept;
reset role;

select is(
  (select string_agg(n || ':' || expected, ' ' order by n) from fixture_bookings),
  pg_temp.fixture_statuses(),
  'n10_all: every fixture booking ends in exactly the expected status'
);
select is(
  (select status::text from public.bookings where id = pg_temp.booking_id(1)),
  'no_show', 'n10_61_minutes: ended 61 minutes ago becomes no_show'
);
select is(
  (select status::text from public.bookings where id = pg_temp.booking_id(2)),
  'no_show', 'n10_days: ended days ago becomes no_show'
);
select is(
  (select status::text from public.bookings where id = pg_temp.booking_id(14)),
  'no_show', 'n10_suspended_participant: a suspended participant changes nothing for the sweep'
);
select is(
  (select status::text from public.bookings where id = pg_temp.booking_id(3)),
  'confirmed', 'n10_59_minutes: ended 59 minutes ago is left alone'
);
select is(
  (select status::text from public.bookings where id = pg_temp.booking_id(4)),
  'confirmed', 'n10_60_minutes: ended exactly 1 hour ago is not yet more than 1 hour'
);
select is(
  (select status::text from public.bookings where id = pg_temp.booking_id(5)),
  'confirmed', 'n10_in_progress: a session in progress is left alone'
);
select is(
  (select status::text from public.bookings where id = pg_temp.booking_id(6)),
  'confirmed', 'n10_future: a session that has not started is left alone'
);
select is(
  (select status::text from public.bookings where id = pg_temp.booking_id(7)),
  'confirmed', 'r01_no_time: a 60-day-old booking with NULL times is left alone'
);
select is(
  (select string_agg(status::text, ',' order by id) from public.bookings
    where id in (pg_temp.booking_id(8), pg_temp.booking_id(9), pg_temp.booking_id(10),
                 pg_temp.booking_id(11))),
  'completed,cancelled,no_show,cancelled',
  'n10_closed: completed, cancelled and no_show bookings are left alone'
);
select is(
  (select status::text from public.bookings where id = pg_temp.booking_id(12)),
  'completed', 'n10_complete_wins: a booking completed before the sweep stays completed'
);

select cmp_ok((select swept from first_run), '>=', 3, 'n10_count_floor: the count covers the fixtures');
select is(
  (select swept from first_run),
  (select count(*)::integer from public.bookings b
     join bookings_before o using (id) where b.status <> o.status),
  'n10_count: the returned number equals the rows changed'
);
select is_empty(
  $$(select * from everything_before except select * from everything_else)
    union all
    (select * from everything_else except select * from everything_before)$$,
  'n10_only_status: no other booking column and no row of any other table changed'
);
select is(
  (select row(b.reschedule_count, b.daily_room_url, s.is_booked)::text
     from public.bookings b, public.availability_slots s
    where b.id = pg_temp.booking_id(1) and s.id = '00000000-0000-0000-0000-00000000d301'),
  '(2,https://example.test/room,t)',
  'n10_kept: the swept booking keeps its count and room, and its slot stays booked'
);
select is(
  (select row(p.is_suspended, p.avg_rating, p.rating_count)::text
     from public.profiles p where p.id = '00000000-0000-0000-0000-00000000d002'),
  '(f,4.00,1)',
  'n10_no_penalty: the tutor keeps their rating and is not suspended'
);
select is(
  (select count(*) from public.notifications),
  (select count(*) from everything_before where kind = 'notification'),
  'r05_no_notice: nobody is notified of a no-show'
);

-- Idempotent, and a run with nothing to do.
create temporary table after_first as select * from public.bookings;
set local role service_role;
select is(public.sweep_no_shows(), 0, 'n10_again: a second run has nothing to do and returns 0');
reset role;
select is_empty(
  $$select * from public.bookings except select * from after_first$$,
  'n10_again_unchanged: the second run changed no row'
);

-- Afterwards the existing rules apply to the swept booking.
set local role authenticated;
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000d201')$$,
  'P0001', 'wrong_state', 'r06_sweep_first: complete_booking loses to a sweep that ran first'
);
select throws_ok(
  $$select public.cancel_booking('00000000-0000-0000-0000-00000000d201')$$,
  'P0001', 'wrong_state', 'r02_sweep_first: a swept booking cannot be cancelled'
);
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000d201', 'Where were you?')$$,
  'P0001', 'chat_closed', 'n12_closed: no new chat message on a swept booking'
);
select is(
  (select count(*) from public.messages where booking_id = '00000000-0000-0000-0000-00000000d201'),
  1::bigint, 'n12_read: earlier messages stay readable'
);
select is(
  (select row(state, room_url)::text
     from public.get_call_access('00000000-0000-0000-0000-00000000d201')),
  '(ended,)', 'n15_call: the call gate says ended and gives no room URL'
);
select throws_ok(
  $$insert into public.ratings (booking_id, ratee_id, stars)
    values ('00000000-0000-0000-0000-00000000d201', '00000000-0000-0000-0000-00000000d002', 1)$$,
  '42501', null, 'n14_not_completed: a swept booking cannot be rated'
);
select lives_ok(
  $$insert into public.reports (reported_user_id, booking_id, reason)
    values ('00000000-0000-0000-0000-00000000d002', '00000000-0000-0000-0000-00000000d201',
            'Did not come')$$,
  'prd12_report: a participant can still report the other one'
);
reset role;
select is(
  (select status::text from public.bookings where id = pg_temp.booking_id(1)),
  'no_show', 'n10_stays: none of those attempts changed the status'
);

select * from finish();
rollback;
