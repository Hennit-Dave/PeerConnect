-- PRD §9, §8. Proves R-06, N-10, N-11, N-12, N-05, N-01 for complete_booking: only a participant,
-- only a confirmed booking whose start has passed by the server clock, never 'no_show', and a
-- second call changes nothing. Chat turns read-only once the booking is completed.
begin;
select plan(24);

-- Ids: f0xx users, f1xx requests, f2xx bookings, f4xx messages.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000f001', 'fixture-done-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f002', 'fixture-done-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f003', 'fixture-done-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f004', 'fixture-done-suspended-requester@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true
 where id in ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002',
              '00000000-0000-0000-0000-00000000f003', '00000000-0000-0000-0000-00000000f004');
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000f004';

insert into public.requests (id, requester_id, description, status)
select ('00000000-0000-0000-0000-00000000f1' || lpad(n::text, 2, '0'))::uuid,
       case when n = 7 then '00000000-0000-0000-0000-00000000f004'::uuid
            else '00000000-0000-0000-0000-00000000f001'::uuid end,
       'Done ' || n, 'claimed'
  from generate_series(1, 8) as n;

insert into public.bookings
  (id, request_id, requester_id, tutor_id, status, scheduled_start_utc, scheduled_end_utc,
   daily_room_url, reschedule_count)
values
  -- 01 in progress, the main path
  ('00000000-0000-0000-0000-00000000f201', '00000000-0000-0000-0000-00000000f101',
   '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002', 'confirmed',
   now() - interval '5 minutes', now() + interval '55 minutes', 'https://example.test/room', 1),
  -- 02 inside the 10-minute window, not started
  ('00000000-0000-0000-0000-00000000f202', '00000000-0000-0000-0000-00000000f102',
   '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002', 'confirmed',
   now() + interval '5 minutes', now() + interval '1 hour 5 minutes', 'https://example.test/room', 0),
  -- 03 starts exactly now
  ('00000000-0000-0000-0000-00000000f203', '00000000-0000-0000-0000-00000000f103',
   '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002', 'confirmed',
   now(), now() + interval '1 hour', 'https://example.test/room', 0),
  -- 04 no time yet
  ('00000000-0000-0000-0000-00000000f204', '00000000-0000-0000-0000-00000000f104',
   '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002', 'confirmed',
   null, null, null, 0),
  -- 05 cancelled
  ('00000000-0000-0000-0000-00000000f205', '00000000-0000-0000-0000-00000000f105',
   '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002', 'cancelled',
   now() - interval '5 minutes', now() + interval '55 minutes', null, 0),
  -- 06 tomorrow
  ('00000000-0000-0000-0000-00000000f206', '00000000-0000-0000-0000-00000000f106',
   '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002', 'confirmed',
   now() + interval '1 day', now() + interval '1 day 1 hour', null, 0),
  -- 07 the requester is suspended
  ('00000000-0000-0000-0000-00000000f207', '00000000-0000-0000-0000-00000000f107',
   '00000000-0000-0000-0000-00000000f004', '00000000-0000-0000-0000-00000000f002', 'confirmed',
   now() - interval '5 minutes', now() + interval '55 minutes', null, 0),
  -- 08 already marked no_show by the sweep
  ('00000000-0000-0000-0000-00000000f208', '00000000-0000-0000-0000-00000000f108',
   '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002', 'no_show',
   now() - interval '3 hours', now() - interval '2 hours', null, 0);

-- A message sent while the session was still open.
insert into public.messages (id, booking_id, sender_id, content) values
  ('00000000-0000-0000-0000-00000000f401', '00000000-0000-0000-0000-00000000f201',
   '00000000-0000-0000-0000-00000000f002', 'See you in the call');

create temporary table before_f201 as
  select * from public.bookings where id = '00000000-0000-0000-0000-00000000f201';

-- Refusals.
set local role anon;
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f201')$$,
  '42501', null, 'r06_anon: anon cannot execute complete_booking'
);
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f003","role":"authenticated"}';
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f201')$$,
  'P0001', 'not_allowed', 'r06_stranger: someone outside the booking is refused'
);
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000ffff')$$,
  'P0001', 'not_allowed', 'r06_missing: a missing booking gets the same refusal'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f004","role":"authenticated"}';
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f207')$$,
  'P0001', 'not_allowed', 'n05_suspended: a suspended participant is refused'
);

set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f001","role":"authenticated"}';
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f202')$$,
  'P0001', 'wrong_state', 'r06_in_window: refused inside the 10-minute window before the start'
);
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f206')$$,
  'P0001', 'wrong_state', 'r06_future: refused for a session tomorrow'
);
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f204')$$,
  'P0001', 'wrong_state', 'r01_no_time: refused while the times are NULL'
);
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f205')$$,
  'P0001', 'wrong_state', 'r06_cancelled: refused for a cancelled booking'
);
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f208')$$,
  'P0001', 'wrong_state', 'n10_no_show: refused for a no_show booking'
);

-- Allowed path, from either side, and at the exact start.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f002","role":"authenticated"}';
select lives_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f201')$$,
  'r06_tutor: the tutor completes the session'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f001","role":"authenticated"}';
select lives_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f201')$$,
  'r06_twice: a second call from the requester is harmless'
);
select lives_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f203')$$,
  'r06_at_start: allowed at the exact start time'
);
select is(
  (select state from public.get_call_access('00000000-0000-0000-0000-00000000f201')),
  'ended',
  'r06_call_ended: the call gate now says ended'
);

-- Chat is read-only after completion, and reads stay allowed (N-12).
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f201', 'Thanks')$$,
  'P0001', 'chat_closed', 'n12_closed: no new message once the booking is completed'
);
select is(
  (select count(*) from public.messages where booking_id = '00000000-0000-0000-0000-00000000f201'),
  1::bigint,
  'n12_read: earlier messages stay readable'
);
reset role;

-- Only the status moved.
select is(
  (select status::text from public.bookings where id = '00000000-0000-0000-0000-00000000f201'),
  'completed',
  'r06_status: the booking is completed'
);
select ok(
  (select b.scheduled_start_utc = o.scheduled_start_utc
      and b.scheduled_end_utc = o.scheduled_end_utc
      and b.daily_room_url = o.daily_room_url
      and b.reschedule_count = o.reschedule_count
      and b.requester_id = o.requester_id
      and b.tutor_id = o.tutor_id
     from public.bookings b join before_f201 o using (id)),
  'r06_only_status: times, room, reschedule count and people are unchanged'
);
select is(
  (select status::text from public.bookings where id = '00000000-0000-0000-0000-00000000f203'),
  'completed',
  'r06_at_start_status: the session at its exact start is completed'
);
select is(
  (select string_agg(status::text, ',' order by id) from public.bookings
    where id in ('00000000-0000-0000-0000-00000000f202', '00000000-0000-0000-0000-00000000f204',
                 '00000000-0000-0000-0000-00000000f205', '00000000-0000-0000-0000-00000000f206',
                 '00000000-0000-0000-0000-00000000f207', '00000000-0000-0000-0000-00000000f208')),
  'confirmed,confirmed,cancelled,confirmed,confirmed,no_show',
  'r06_refused_unchanged: every refused booking kept its status'
);
select is(
  (select count(*) from public.bookings
    where status = 'no_show' and requester_id in ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f004')),
  1::bigint,
  'n10_never_no_show: complete_booking set no booking to no_show'
);
select ok(
  (select p.prosecdef and p.proconfig = array['search_path=public, pg_temp']
     from pg_proc p where p.oid = 'public.complete_booking(uuid)'::regprocedure),
  'sec09_definer: complete_booking is security definer with a fixed search_path'
);

-- N-01: the tutor of this booking has not confirmed eligibility.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000f005', 'fixture-done-ineligible-tutor@pgtap.invalid');
insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-00000000f109', '00000000-0000-0000-0000-00000000f001', 'Done 9', 'claimed');
insert into public.bookings
  (id, request_id, requester_id, tutor_id, status, scheduled_start_utc, scheduled_end_utc)
values
  ('00000000-0000-0000-0000-00000000f209', '00000000-0000-0000-0000-00000000f109',
   '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f005', 'confirmed',
   now() - interval '5 minutes', now() + interval '55 minutes');
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f005","role":"authenticated"}';
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f209')$$,
  'P0001', 'not_allowed', 'n01_ineligible: age_eligibility_confirmed = false cannot complete'
);
set local request.jwt.claims to '{"role":"authenticated"}';
select throws_ok(
  $$select public.complete_booking('00000000-0000-0000-0000-00000000f209')$$,
  'P0001', 'not_allowed', 'n05_no_user: a token without a user cannot complete'
);
reset role;
select is(
  (select status::text from public.bookings where id = '00000000-0000-0000-0000-00000000f209'),
  'confirmed', 'n01_unchanged: the booking is still confirmed'
);

select * from finish();
rollback;
