-- PRD §7, R-01, R-02. Proves N-09, R-01, R-02 for book_slot and cancel_booking.
begin;
select plan(15);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000601', 'fixture-req@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000602', 'fixture-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000603', 'fixture-stranger@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true;

insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-000000000611', '00000000-0000-0000-0000-000000000601', 'Req A', 'claimed'),
  ('00000000-0000-0000-0000-000000000612', '00000000-0000-0000-0000-000000000601', 'Req B', 'claimed'),
  ('00000000-0000-0000-0000-000000000613', '00000000-0000-0000-0000-000000000601', 'Req C', 'claimed');

insert into public.bookings (id, request_id, requester_id, tutor_id, status) values
  ('00000000-0000-0000-0000-000000000621', '00000000-0000-0000-0000-000000000611', '00000000-0000-0000-0000-000000000601', '00000000-0000-0000-0000-000000000602', 'confirmed'),
  ('00000000-0000-0000-0000-000000000622', '00000000-0000-0000-0000-000000000612', '00000000-0000-0000-0000-000000000601', '00000000-0000-0000-0000-000000000602', 'confirmed'),
  ('00000000-0000-0000-0000-000000000623', '00000000-0000-0000-0000-000000000613', '00000000-0000-0000-0000-000000000601', '00000000-0000-0000-0000-000000000602', 'confirmed');

insert into public.availability_slots (id, tutor_id, start_utc, end_utc, is_booked) values
  ('00000000-0000-0000-0000-000000000631', '00000000-0000-0000-0000-000000000602', now() + interval '2 days', now() + interval '2 days 1 hour', false),
  ('00000000-0000-0000-0000-000000000632', '00000000-0000-0000-0000-000000000602', now() - interval '2 hours', now() - interval '1 hour', false);

-- anon denied
set local role anon;
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000621', '00000000-0000-0000-0000-000000000631')$$,
  '42501', null, 'anon_denied: book_slot'
);
select throws_ok(
  $$select public.cancel_booking('00000000-0000-0000-0000-000000000621')$$,
  '42501', null, 'anon_denied: cancel_booking'
);
reset role;

-- tutor cannot call book_slot (requester only)
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000602","role":"authenticated"}';
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000621', '00000000-0000-0000-0000-000000000631')$$,
  'P0001', 'not_allowed', 'book_slot: tutor cannot book slot'
);
reset role;

-- requester cannot book a past slot
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000601","role":"authenticated"}';
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000621', '00000000-0000-0000-0000-000000000632')$$,
  'P0001', 'slot_unavailable', 'book_slot: past slot rejected'
);

-- valid book_slot succeeds
select lives_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000621', '00000000-0000-0000-0000-000000000631')$$,
  'n09_allowed: requester books future unbooked slot'
);

-- N-09: second booking cannot take the same already-booked slot
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000622', '00000000-0000-0000-0000-000000000631')$$,
  'P0001', 'slot_unavailable', 'n09_double_book: second booking cannot take booked slot'
);
reset role;

select ok(
  (select b.scheduled_start_utc = s.start_utc and b.scheduled_end_utc = s.end_utc and s.is_booked
     from public.bookings b
     join public.availability_slots s on s.id = '00000000-0000-0000-0000-000000000631'
    where b.id = '00000000-0000-0000-0000-000000000621'),
  'n09_times_match: booking scheduled times equal slot times and slot is_booked = true'
);

-- cancel_booking: stranger rejected
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000603","role":"authenticated"}';
select throws_ok(
  $$select public.cancel_booking('00000000-0000-0000-0000-000000000621')$$,
  'P0001', 'not_allowed', 'r02_stranger: non-participant cannot cancel booking'
);
reset role;

-- cancel_booking: refused after scheduled_start_utc
update public.bookings
   set scheduled_start_utc = now() - interval '5 minutes',
       scheduled_end_utc = now() + interval '55 minutes'
 where id = '00000000-0000-0000-0000-000000000623';

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000601","role":"authenticated"}';
select throws_ok(
  $$select public.cancel_booking('00000000-0000-0000-0000-000000000623')$$,
  'P0001', 'wrong_state', 'r02_after_start: cannot cancel booking after scheduled_start_utc'
);

-- cancel_booking: requester cancels scheduled confirmed booking before start
select lives_ok(
  $$select public.cancel_booking('00000000-0000-0000-0000-000000000621')$$,
  'r02_cancel_scheduled: participant cancels confirmed booking before start'
);

-- book_slot refused on cancelled booking
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000621', '00000000-0000-0000-0000-000000000631')$$,
  'P0001', 'wrong_state', 'r02_no_rebook_cancelled: cannot book_slot on cancelled booking'
);

-- cancel_booking: allowed while scheduled times are NULL (booking 622)
select lives_ok(
  $$select public.cancel_booking('00000000-0000-0000-0000-000000000622')$$,
  'r02_cancel_unscheduled: participant cancels booking while times are NULL'
);
reset role;

select is(
  (select is_booked from public.availability_slots where id = '00000000-0000-0000-0000-000000000631'),
  false,
  'r02_frees_slot: cancel_booking releases the booked slot'
);

select is(
  (select status::text from public.requests where id = '00000000-0000-0000-0000-000000000611'),
  'claimed',
  'r02_request_stays_claimed: request remains claimed after booking cancel'
);

select ok(
  (select count(*) = 1
     from public.notifications
    where user_id = '00000000-0000-0000-0000-000000000602'
      and type = 'booking_cancelled'
      and payload->>'booking_id' = '00000000-0000-0000-0000-000000000621')
  and not exists (
    select 1 from public.notifications
    where user_id = '00000000-0000-0000-0000-000000000601'
      and type = 'booking_cancelled'
      and payload->>'booking_id' = '00000000-0000-0000-0000-000000000621'
  ),
  'r02_notify_other_only: booking_cancelled notification sent to other party only'
);

select * from finish();
rollback;
