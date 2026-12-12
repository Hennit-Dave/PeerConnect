-- PRD §7, §12. Proves N-05, N-08, N-09 for book_slot and the requester's slot read.
begin;
select plan(18);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000901', 'fixture-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000902', 'fixture-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000903', 'fixture-stranger@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true;

insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-000000000911', '00000000-0000-0000-0000-000000000901', 'Req A', 'claimed');

insert into public.bookings (id, request_id, requester_id, tutor_id, status) values
  ('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000911',
   '00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000902', 'confirmed');

insert into public.availability_slots (id, tutor_id, start_utc, end_utc) values
  ('00000000-0000-0000-0000-000000000931', '00000000-0000-0000-0000-000000000902',
   now() + interval '2 days', now() + interval '2 days 1 hour'),
  ('00000000-0000-0000-0000-000000000932', '00000000-0000-0000-0000-000000000902',
   now() + interval '3 days', now() + interval '3 days 1 hour');

-- Baseline, so the empty reads below are not vacuous.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select is(
  (select count(*) from public.availability_slots), 2::bigint,
  'baseline: requester reads the tutor''s two open slots'
);
reset role;

-- 1. The requester blocked the tutor.
insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000902');

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000931')$$,
  'P0001', 'not_allowed', 'n08_requester_blocked: book_slot refused'
);
select is_empty(
  $$select id from public.availability_slots$$,
  'n08_requester_blocked: requester reads zero slots'
);

-- The owner policy is unchanged.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000902","role":"authenticated"}';
select is(
  (select count(*) from public.availability_slots), 2::bigint,
  'owner_unchanged: the tutor still reads their own slots'
);
reset role;

delete from public.blocks;

-- 2. The tutor blocked the requester.
insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-000000000902', '00000000-0000-0000-0000-000000000901');

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000931')$$,
  'P0001', 'not_allowed', 'n08_tutor_blocked: book_slot refused'
);
select is_empty(
  $$select id from public.availability_slots$$,
  'n08_tutor_blocked: requester reads zero slots'
);
reset role;

delete from public.blocks;

-- 3. The tutor is suspended.
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000902';

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000931')$$,
  'P0001', 'not_allowed', 'n08_tutor_suspended: book_slot refused'
);
select is_empty(
  $$select id from public.availability_slots$$,
  'n08_tutor_suspended: requester reads zero slots'
);
reset role;

select ok(
  (select count(*) = 2 from public.availability_slots
    where tutor_id = '00000000-0000-0000-0000-000000000902' and not is_booked)
  and (select scheduled_start_utc is null and scheduled_end_utc is null
         from public.bookings where id = '00000000-0000-0000-0000-000000000921'),
  'n09_refusals_change_nothing: both slots stay open and the booking keeps NULL times'
);

update public.profiles set is_suspended = false
 where id = '00000000-0000-0000-0000-000000000902';

-- A block between the tutor and someone else does not hide anything from this requester.
insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-000000000903', '00000000-0000-0000-0000-000000000902');

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select is(
  (select count(*) from public.availability_slots), 2::bigint,
  'n08_third_party_block: requester still reads the slots'
);

-- 5. An unrelated user reads none of the tutor's slots and cannot book.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000903","role":"authenticated"}';
select is_empty(
  $$select id from public.availability_slots$$,
  'db07_unrelated: unrelated user reads zero slots'
);
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000931')$$,
  'P0001', 'not_allowed', 'db11_unrelated: unrelated user cannot book'
);
reset role;

set local role anon;
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000931')$$,
  '42501', null, 'anon_denied: book_slot'
);
reset role;

-- A suspended requester is still refused (N-05).
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000901';

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000931')$$,
  'P0001', 'not_allowed', 'n05_suspended_requester: book_slot refused'
);
select is_empty(
  $$select id from public.availability_slots$$,
  'n05_suspended_requester: requester reads zero slots'
);
reset role;

-- 4. With the block gone and nobody suspended, reading and booking work again.
update public.profiles set is_suspended = false
 where id = '00000000-0000-0000-0000-000000000901';
delete from public.blocks;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select is(
  (select count(*) from public.availability_slots), 2::bigint,
  'restored: requester reads the slots again'
);
select lives_ok(
  $$select public.book_slot('00000000-0000-0000-0000-000000000921', '00000000-0000-0000-0000-000000000931')$$,
  'restored: requester books a slot'
);
reset role;

select ok(
  (select b.scheduled_start_utc = s.start_utc and b.scheduled_end_utc = s.end_utc and s.is_booked
     from public.bookings b
     join public.availability_slots s on s.id = '00000000-0000-0000-0000-000000000931'
    where b.id = '00000000-0000-0000-0000-000000000921'),
  'restored: booking times equal the booked slot'
);

select * from finish();
rollback;
