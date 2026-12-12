-- PRD §6. Proves N-01, N-05, N-07, R-01, L-13 for claim_request.
begin;
select plan(18);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000501', 'fixture-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000502', 'fixture-tutor1@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000503', 'fixture-tutor2@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000504', 'fixture-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000505', 'fixture-ineligible@pgtap.invalid');

update public.profiles
   set age_eligibility_confirmed = true
 where id in (
   '00000000-0000-0000-0000-000000000501',
   '00000000-0000-0000-0000-000000000502',
   '00000000-0000-0000-0000-000000000503',
   '00000000-0000-0000-0000-000000000504'
 );
update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000504';

insert into public.requests (id, requester_id, description)
values ('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000501', 'Help with calculus');

-- anon denied
set local role anon;
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000502')$$,
  '42501', null,
  'anon_denied: anon cannot execute claim_request'
);
reset role;

-- ineligible tutor rejected
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000505","role":"authenticated"}';
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000505')$$,
  'P0001', 'not_allowed',
  'n01_ineligible: unconfirmed tutor cannot claim request'
);
reset role;

-- suspended tutor rejected
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000504","role":"authenticated"}';
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000504')$$,
  'P0001', 'not_allowed',
  'n07_suspended: suspended tutor cannot claim request'
);
reset role;

-- forged tutor_id rejected
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000502","role":"authenticated"}';
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000503')$$,
  'P0001', 'not_allowed',
  'n07_forged_id: rejects tutor_id different from caller'
);
reset role;

-- self-claim rejected
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000501","role":"authenticated"}';
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000501')$$,
  'P0001', 'own_request',
  'n07_self_claim: requester cannot claim own request'
);
reset role;

-- block direction 1: tutor blocked requester
insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-000000000502', '00000000-0000-0000-0000-000000000501');

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000502","role":"authenticated"}';
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000502')$$,
  'P0001', 'blocked',
  'n07_blocked_dir1: rejects claim when tutor blocked requester'
);
reset role;

-- block direction 2: requester blocked tutor
delete from public.blocks;
insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-000000000501', '00000000-0000-0000-0000-000000000502');

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000502","role":"authenticated"}';
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000502')$$,
  'P0001', 'blocked',
  'n07_blocked_dir2: rejects claim when requester blocked tutor'
);
reset role;

-- remove block -> valid claim succeeds
delete from public.blocks;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000502","role":"authenticated"}';
select lives_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000502')$$,
  'n07_allowed: eligible unblocked tutor claims open request'
);
reset role;

-- second claim fails with already_claimed
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000503","role":"authenticated"}';
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000511', '00000000-0000-0000-0000-000000000503')$$,
  'P0001', 'already_claimed',
  'n07_second_claim: second tutor gets already_claimed'
);
reset role;

select is(
  (select count(*) from public.bookings where request_id = '00000000-0000-0000-0000-000000000511'),
  1::bigint,
  'r01_single_booking: exactly one booking row created'
);

select is(
  (select status::text from public.bookings where request_id = '00000000-0000-0000-0000-000000000511'),
  'confirmed',
  'r01_status: new booking starts confirmed'
);

select ok(
  (select scheduled_start_utc is null and scheduled_end_utc is null
     from public.bookings where request_id = '00000000-0000-0000-0000-000000000511'),
  'r01_null_times: new booking starts with NULL scheduled times'
);

-- tutor can now read the claimed request
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000502","role":"authenticated"}';
select is(
  (select count(*) from public.requests where id = '00000000-0000-0000-0000-000000000511'),
  1::bigint,
  'booking_tutor_reads_request: claiming tutor can read claimed request'
);
reset role;

-- Decision 2A-3: open request past expires_at raises expired, creates no booking, stays open
insert into public.requests (id, requester_id, description)
values ('00000000-0000-0000-0000-000000000512', '00000000-0000-0000-0000-000000000501', 'Past expiry');
update public.requests
   set expires_at = now() - interval '1 minute'
 where id = '00000000-0000-0000-0000-000000000512';

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000502","role":"authenticated"}';
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000512', '00000000-0000-0000-0000-000000000502')$$,
  'P0001', 'expired',
  'n07_expired_raises: open request past expires_at raises expired'
);
reset role;

select is(
  (select count(*) from public.bookings where request_id = '00000000-0000-0000-0000-000000000512'),
  0::bigint,
  'n07_expired_no_booking: expired claim creates no booking'
);
select is(
  (select status::text from public.requests where id = '00000000-0000-0000-0000-000000000512'),
  'open',
  'n07_expired_stays_open: expired claim leaves request status open'
);

-- Decision 2A-2: claiming a suspended requester's request raises not_found and creates no booking
insert into public.requests (id, requester_id, description)
values ('00000000-0000-0000-0000-000000000513', '00000000-0000-0000-0000-000000000504', 'From suspended');

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000502","role":"authenticated"}';
select throws_ok(
  $$select public.claim_request('00000000-0000-0000-0000-000000000513', '00000000-0000-0000-0000-000000000502')$$,
  'P0001', 'not_found',
  'n07_suspended_requester_not_found: claiming suspended requester raises not_found'
);
reset role;

select is(
  (select count(*) from public.bookings where request_id = '00000000-0000-0000-0000-000000000513'),
  0::bigint,
  'n07_suspended_requester_no_booking: suspended requester claim creates no booking'
);

select * from finish();
rollback;
