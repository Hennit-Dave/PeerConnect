-- PRD §13. Proves N-16, R-09, N-09, N-11, N-05, N-01 for reschedule_booking and
-- is_reschedule_window_open. now() is fixed for the whole transaction, so the cut-off
-- boundaries below are exact without waiting.
begin;
select plan(35);

-- Ids: 09xx users, 091x requests, 092x bookings, 093x/094x slots.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000901', 'fixture-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000902', 'fixture-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000903', 'fixture-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000904', 'fixture-other-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000905', 'fixture-suspended-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000906', 'fixture-blocked-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000907', 'fixture-second-requester@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true;
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000905';

-- The tutor blocked this requester. Both sides of the pair must be refused.
insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-000000000902', '00000000-0000-0000-0000-000000000906');

insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-000000000911', '00000000-0000-0000-0000-000000000901', 'Main', 'claimed'),
  ('00000000-0000-0000-0000-000000000912', '00000000-0000-0000-0000-000000000905', 'Suspended', 'claimed'),
  ('00000000-0000-0000-0000-000000000913', '00000000-0000-0000-0000-000000000906', 'Blocked', 'claimed'),
  ('00000000-0000-0000-0000-000000000914', '00000000-0000-0000-0000-000000000901', 'Cancelled', 'claimed'),
  ('00000000-0000-0000-0000-000000000915', '00000000-0000-0000-0000-000000000901', 'No time', 'claimed'),
  ('00000000-0000-0000-0000-000000000916', '00000000-0000-0000-0000-000000000901', 'At 1h', 'claimed'),
  ('00000000-0000-0000-0000-000000000917', '00000000-0000-0000-0000-000000000901', 'At 59m59s', 'claimed'),
  ('00000000-0000-0000-0000-000000000918', '00000000-0000-0000-0000-000000000901', 'Started', 'claimed'),
  ('00000000-0000-0000-0000-000000000919', '00000000-0000-0000-0000-000000000901', 'Slot checks', 'claimed'),
  ('00000000-0000-0000-0000-00000000091a', '00000000-0000-0000-0000-000000000907', 'Race', 'claimed');

insert into public.bookings
  (id, request_id, requester_id, tutor_id, status, scheduled_start_utc, scheduled_end_utc, daily_room_url)
values
  -- b1: the main path. Requester moves it, tutor moves it, the third attempt is refused.
  ('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000911',
   '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000902', 'confirmed',
   now() + interval '2 days', now() + interval '2 days 1 hour', 'https://example.test/room-b1'),
  ('00000000-0000-0000-0000-000000000922', '00000000-0000-0000-0000-000000000912',
   '00000000-0000-0000-0000-000000000905', '00000000-0000-0000-0000-000000000902', 'confirmed',
   now() + interval '11 days', now() + interval '11 days 1 hour', null),
  ('00000000-0000-0000-0000-000000000923', '00000000-0000-0000-0000-000000000913',
   '00000000-0000-0000-0000-000000000906', '00000000-0000-0000-0000-000000000902', 'confirmed',
   now() + interval '12 days', now() + interval '12 days 1 hour', null),
  ('00000000-0000-0000-0000-000000000924', '00000000-0000-0000-0000-000000000914',
   '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000902', 'cancelled',
   now() + interval '13 days', now() + interval '13 days 1 hour', null),
  ('00000000-0000-0000-0000-000000000925', '00000000-0000-0000-0000-000000000915',
   '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000902', 'confirmed',
   null, null, null),
  ('00000000-0000-0000-0000-000000000926', '00000000-0000-0000-0000-000000000916',
   '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000902', 'confirmed',
   now() + interval '1 hour', now() + interval '2 hours', null),
  ('00000000-0000-0000-0000-000000000927', '00000000-0000-0000-0000-000000000917',
   '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000902', 'confirmed',
   now() + interval '59 minutes 59 seconds', now() + interval '1 hour 59 minutes 59 seconds', null),
  ('00000000-0000-0000-0000-000000000928', '00000000-0000-0000-0000-000000000918',
   '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000902', 'confirmed',
   now() - interval '10 minutes', now() + interval '50 minutes', null),
  ('00000000-0000-0000-0000-000000000929', '00000000-0000-0000-0000-000000000919',
   '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000902', 'confirmed',
   now() + interval '7 days', now() + interval '7 days 1 hour', null),
  ('00000000-0000-0000-0000-00000000092a', '00000000-0000-0000-0000-00000000091a',
   '00000000-0000-0000-0000-000000000907', '00000000-0000-0000-0000-000000000902', 'confirmed',
   now() + interval '10 days', now() + interval '10 days 1 hour', null);

insert into public.availability_slots (id, tutor_id, start_utc, end_utc, is_booked) values
  -- Booked slots behind the scheduled bookings above.
  ('00000000-0000-0000-0000-000000000931', '00000000-0000-0000-0000-000000000902', now() + interval '2 days', now() + interval '2 days 1 hour', true),
  ('00000000-0000-0000-0000-000000000936', '00000000-0000-0000-0000-000000000902', now() + interval '1 hour', now() + interval '2 hours', true),
  ('00000000-0000-0000-0000-000000000937', '00000000-0000-0000-0000-000000000902', now() + interval '59 minutes 59 seconds', now() + interval '1 hour 59 minutes 59 seconds', true),
  ('00000000-0000-0000-0000-000000000939', '00000000-0000-0000-0000-000000000902', now() + interval '7 days', now() + interval '7 days 1 hour', true),
  ('00000000-0000-0000-0000-00000000093a', '00000000-0000-0000-0000-000000000902', now() + interval '10 days', now() + interval '10 days 1 hour', true),
  ('00000000-0000-0000-0000-00000000093b', '00000000-0000-0000-0000-000000000902', now() + interval '11 days', now() + interval '11 days 1 hour', true),
  ('00000000-0000-0000-0000-00000000093c', '00000000-0000-0000-0000-000000000902', now() + interval '12 days', now() + interval '12 days 1 hour', true),
  -- Open targets.
  ('00000000-0000-0000-0000-000000000942', '00000000-0000-0000-0000-000000000902', now() + interval '3 days', now() + interval '3 days 1 hour', false),
  ('00000000-0000-0000-0000-000000000943', '00000000-0000-0000-0000-000000000902', now() + interval '4 days', now() + interval '4 days 1 hour', false),
  ('00000000-0000-0000-0000-000000000944', '00000000-0000-0000-0000-000000000902', now() + interval '5 days', now() + interval '5 days 1 hour', false),
  ('00000000-0000-0000-0000-000000000946', '00000000-0000-0000-0000-000000000902', now() + interval '6 days', now() + interval '6 days 1 hour', false),
  ('00000000-0000-0000-0000-000000000949', '00000000-0000-0000-0000-000000000902', now() + interval '9 days', now() + interval '9 days 1 hour', false),
  -- Already booked by someone else, in the past, and another tutor's.
  ('00000000-0000-0000-0000-000000000948', '00000000-0000-0000-0000-000000000902', now() + interval '8 days', now() + interval '8 days 1 hour', true),
  ('00000000-0000-0000-0000-00000000094b', '00000000-0000-0000-0000-000000000902', now() - interval '3 hours', now() - interval '2 hours', false),
  ('00000000-0000-0000-0000-00000000094c', '00000000-0000-0000-0000-000000000904', now() + interval '3 days', now() + interval '3 days 1 hour', false);

-- anon
set local role anon;
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000942')$$,
  '42501', null, 'anon cannot execute reschedule_booking');
select throws_ok(
  $$select public.is_reschedule_window_open('00000000-0000-0000-0000-000000000921')$$,
  '42501', null, 'anon cannot execute is_reschedule_window_open');
reset role;

set local role authenticated;

-- Stranger
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000903","role":"authenticated"}';
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000942')$$,
  'P0001', 'not_allowed', 'refuses a reschedule from someone outside the booking');
select throws_ok(
  $$select public.is_reschedule_window_open('00000000-0000-0000-0000-000000000921')$$,
  'P0001', 'not_allowed', 'refuses a window check from someone outside the booking');

-- Suspended participant
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000905","role":"authenticated"}';
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000922', '00000000-0000-0000-0000-000000000944')$$,
  'P0001', 'not_allowed', 'refuses a reschedule from a suspended participant');

-- Blocked pair, from both sides
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000906","role":"authenticated"}';
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000923', '00000000-0000-0000-0000-000000000944')$$,
  'P0001', 'not_allowed', 'refuses a reschedule from the blocked requester');
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000902","role":"authenticated"}';
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000923', '00000000-0000-0000-0000-000000000944')$$,
  'P0001', 'not_allowed', 'refuses a reschedule from the tutor who blocked the requester');

-- Wrong state
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000924', '00000000-0000-0000-0000-000000000944')$$,
  'P0001', 'wrong_state', 'refuses a reschedule of a cancelled booking');
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000925', '00000000-0000-0000-0000-000000000944')$$,
  'P0001', 'wrong_state', 'refuses a reschedule of a booking with no time yet');

-- R-09 boundary
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000927', '00000000-0000-0000-0000-000000000944')$$,
  'P0001', 'too_late', 'refuses a reschedule at 59m59s before the start');
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000928', '00000000-0000-0000-0000-000000000944')$$,
  'P0001', 'too_late', 'refuses a reschedule after the start');
select lives_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000926', '00000000-0000-0000-0000-000000000946')$$,
  'allows a reschedule at exactly 1h00m00s before the start');

-- Slot checks on b9
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000929', '00000000-0000-0000-0000-000000000948')$$,
  'P0001', 'slot_unavailable', 'refuses a slot that is already booked');
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000929', '00000000-0000-0000-0000-00000000094c')$$,
  'P0001', 'slot_unavailable', 'refuses a slot from another tutor');
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000929', '00000000-0000-0000-0000-000000000939')$$,
  'P0001', 'slot_unavailable', 'refuses the booking''s current slot');
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000929', '00000000-0000-0000-0000-00000000094b')$$,
  'P0001', 'slot_unavailable', 'refuses a slot in the past');

-- Window check, on the server clock
select is(public.is_reschedule_window_open('00000000-0000-0000-0000-000000000929'), true,
  'window is open a week before the start');
select is(public.is_reschedule_window_open('00000000-0000-0000-0000-000000000927'), false,
  'window is closed at 59m59s before the start');
select is(public.is_reschedule_window_open('00000000-0000-0000-0000-000000000925'), false,
  'window is closed while no time is set');
reset role;

select ok(
  (select b.scheduled_start_utc = now() + interval '7 days' and b.reschedule_count = 0
          and s9.is_booked and s8.is_booked
     from public.bookings b,
          public.availability_slots s9,
          public.availability_slots s8
    where b.id = '00000000-0000-0000-0000-000000000929'
      and s9.id = '00000000-0000-0000-0000-000000000939'
      and s8.id = '00000000-0000-0000-0000-000000000948'),
  'a refused slot changes nothing: time, count, old slot and taken slot all stay');

-- Success: requester moves b1 to s2
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select lives_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000942')$$,
  'the requester can reschedule');
reset role;

select ok(
  (select b.scheduled_start_utc = s.start_utc and b.scheduled_end_utc = s.end_utc
          and b.reschedule_count = 1
     from public.bookings b
     join public.availability_slots s on s.id = '00000000-0000-0000-0000-000000000942'
    where b.id = '00000000-0000-0000-0000-000000000921'),
  'both times move to the new slot and the count becomes 1');
select ok(
  (select not old.is_booked and new.is_booked
     from public.availability_slots old, public.availability_slots new
    where old.id = '00000000-0000-0000-0000-000000000931'
      and new.id = '00000000-0000-0000-0000-000000000942'),
  'the old slot is released and the new slot is booked');
select is(
  (select count(*) from public.notifications
    where user_id = '00000000-0000-0000-0000-000000000902'
      and type = 'booking_rescheduled'
      and payload->>'booking_id' = '00000000-0000-0000-0000-000000000921'),
  1::bigint, 'the tutor gets exactly one booking_rescheduled row');
select is(
  (select count(*) from public.notifications
    where user_id = '00000000-0000-0000-0000-000000000901'
      and type = 'booking_rescheduled'
      and payload->>'booking_id' = '00000000-0000-0000-0000-000000000921'),
  0::bigint, 'the requester who rescheduled gets no row');
select is(
  (select payload from public.notifications
    where user_id = '00000000-0000-0000-0000-000000000902'
      and type = 'booking_rescheduled'
      and payload->>'booking_id' = '00000000-0000-0000-0000-000000000921'),
  '{"booking_id": "00000000-0000-0000-0000-000000000921"}'::jsonb,
  'the payload holds the booking id and nothing else');

-- Success: tutor moves b1 to s3
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000902","role":"authenticated"}';
select lives_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000943')$$,
  'the tutor can reschedule');
reset role;

select ok(
  (select b.reschedule_count = 2 and b.scheduled_start_utc = s3.start_utc
          and not s2.is_booked and s3.is_booked
          and b.daily_room_url = 'https://example.test/room-b1'
     from public.bookings b,
          public.availability_slots s2,
          public.availability_slots s3
    where b.id = '00000000-0000-0000-0000-000000000921'
      and s2.id = '00000000-0000-0000-0000-000000000942'
      and s3.id = '00000000-0000-0000-0000-000000000943'),
  'second reschedule: count 2, slots swapped, daily_room_url untouched');
select is(
  (select count(*) from public.notifications
    where user_id = '00000000-0000-0000-0000-000000000901'
      and type = 'booking_rescheduled'
      and payload->>'booking_id' = '00000000-0000-0000-0000-000000000921'),
  1::bigint, 'the requester gets exactly one row when the tutor reschedules');

-- Third reschedule
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000944')$$,
  'P0001', 'reschedule_limit', 'refuses a third reschedule');
reset role;

select ok(
  (select b.reschedule_count = 2 and b.scheduled_start_utc = s3.start_utc and not s4.is_booked
     from public.bookings b,
          public.availability_slots s3,
          public.availability_slots s4
    where b.id = '00000000-0000-0000-0000-000000000921'
      and s3.id = '00000000-0000-0000-0000-000000000943'
      and s4.id = '00000000-0000-0000-0000-000000000944'),
  'after the third attempt the count stays 2 and nothing moves');

-- Two callers race for one open slot: only the first wins.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select lives_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-000000000929', '00000000-0000-0000-0000-000000000949')$$,
  'first caller takes the open slot');
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000907","role":"authenticated"}';
select throws_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-00000000092a', '00000000-0000-0000-0000-000000000949')$$,
  'P0001', 'slot_unavailable', 'second caller is refused the same slot');
reset role;

select ok(
  (select b.reschedule_count = 0 and b.scheduled_start_utc = now() + interval '10 days'
          and s10.is_booked
     from public.bookings b, public.availability_slots s10
    where b.id = '00000000-0000-0000-0000-00000000092a'
      and s10.id = '00000000-0000-0000-0000-00000000093a'),
  'the losing booking keeps its time, count and slot');
select is(
  (select count(*) from public.bookings
    where scheduled_start_utc = now() + interval '9 days'
      and tutor_id = '00000000-0000-0000-0000-000000000902'),
  1::bigint, 'exactly one booking holds the raced slot');

select * from finish();
rollback;
