-- PRD §3, §5. Proves N-01, N-05, N-08, N-13, R-02 for requests and request_subjects.
begin;
select plan(23);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000301', 'fixture-req-owner@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000302', 'fixture-viewer@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000303', 'fixture-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000304', 'fixture-ineligible@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000305', 'fixture-blocked-peer@pgtap.invalid');

update public.profiles
   set age_eligibility_confirmed = true
 where id in (
   '00000000-0000-0000-0000-000000000301',
   '00000000-0000-0000-0000-000000000302',
   '00000000-0000-0000-0000-000000000303',
   '00000000-0000-0000-0000-000000000305'
 );
update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000303';

insert into public.subjects (id, name, normalized_name)
values ('00000000-0000-0000-0000-000000000311', 'Statics', 'statics');

select ok(
  (select relrowsecurity from pg_class where oid = 'public.requests'::regclass),
  'rls_enabled: requests has RLS on'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.request_subjects'::regclass),
  'rls_enabled: request_subjects has RLS on'
);

set local role anon;
select throws_ok(
  $$select id from public.requests$$,
  '42501', null,
  'anon_denied: anon cannot select requests'
);
reset role;

-- N-01 through create_request
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000304","role":"authenticated"}';
select throws_ok(
  $$select public.create_request('Need help with statics', '[]'::jsonb, array['00000000-0000-0000-0000-000000000311']::uuid[])$$,
  'P0001', 'not_allowed',
  'ineligible_denied: unconfirmed user cannot create request (N-01)'
);
reset role;

-- N-05 through create_request
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000303","role":"authenticated"}';
select throws_ok(
  $$select public.create_request('Need help with statics', '[]'::jsonb, array['00000000-0000-0000-0000-000000000311']::uuid[])$$,
  'P0001', 'not_allowed',
  'suspended_denied: suspended user cannot create request (N-05)'
);
reset role;

-- N-13: client-supplied expires_at is ignored (set to created_at + 7 days)
insert into public.requests (id, requester_id, description, expires_at)
values (
  '00000000-0000-0000-0000-000000000321',
  '00000000-0000-0000-0000-000000000301',
  'Req 1 for statics help',
  now() + interval '365 days'
);

select is(
  (select expires_at from public.requests where id = '00000000-0000-0000-0000-000000000321'),
  (select created_at + interval '7 days' from public.requests where id = '00000000-0000-0000-0000-000000000321'),
  'n13_expires_at: ignores client expires_at and sets created_at + 7 days'
);

-- N-13: 5 open requests allowed via create_request, 6th rejected
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000301","role":"authenticated"}';

select public.create_request('Req 2 for statics help', '[]'::jsonb, array['00000000-0000-0000-0000-000000000311']::uuid[]);
select public.create_request('Req 3 for statics help', '[]'::jsonb, array['00000000-0000-0000-0000-000000000311']::uuid[]);
select public.create_request('Req 4 for statics help', '[]'::jsonb, array['00000000-0000-0000-0000-000000000311']::uuid[]);
select public.create_request('Req 5 for statics help', '[]'::jsonb, array['00000000-0000-0000-0000-000000000311']::uuid[]);

select throws_ok(
  $$select public.create_request('Req 6 for statics help', '[]'::jsonb, array['00000000-0000-0000-0000-000000000311']::uuid[])$$,
  'P0001', 'request_cap_reached',
  'n13_cap: sixth open request fails'
);

-- R-02: requester cannot set claimed directly, can cancel open request, then cap frees a slot
select throws_ok(
  $$update public.requests set status = 'claimed'
    where id = '00000000-0000-0000-0000-000000000321'$$,
  '42501', null,
  'r02_cancel_only: requester cannot set status to claimed'
);

select lives_ok(
  $$update public.requests set status = 'cancelled'
    where id = '00000000-0000-0000-0000-000000000321'$$,
  'r02_cancel_open: requester can cancel own open request'
);

select lives_ok(
  $$select public.create_request('Req 6 after cancelling one', '[]'::jsonb, array['00000000-0000-0000-0000-000000000311']::uuid[])$$,
  'n13_cap_open_only: cap counts only open requests'
);

-- Direct client INSERT into requests and request_subjects is revoked (create_request only)
select throws_ok(
  $$insert into public.requests (requester_id, description)
    values ('00000000-0000-0000-0000-000000000301', 'Direct insert denied')$$,
  '42501', null,
  'direct_insert_denied: authenticated cannot insert directly into requests'
);
select throws_ok(
  $$insert into public.request_subjects (request_id, subject_id)
    values ('00000000-0000-0000-0000-000000000321', '00000000-0000-0000-0000-000000000311')$$,
  '42501', null,
  'direct_insert_denied: authenticated cannot insert directly into request_subjects'
);
reset role;

-- R-02: cannot cancel a claimed request directly
update public.requests
   set status = 'claimed'
 where id = '00000000-0000-0000-0000-000000000321';

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000301","role":"authenticated"}';
select is_empty(
  $$update public.requests set status = 'cancelled'
    where id = '00000000-0000-0000-0000-000000000321' returning id$$,
  'r02_no_cancel_claimed: requester cannot cancel a claimed request directly'
);
reset role;

-- N-08: blocks hide requests in both directions
insert into public.requests (id, requester_id, description) values
  ('00000000-0000-0000-0000-000000000322', '00000000-0000-0000-0000-000000000305', 'Blocked peer req');

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000302","role":"authenticated"}';
select ok(
  exists (select 1 from public.requests where id = '00000000-0000-0000-0000-000000000322'),
  'n08_visible: non-blocked open request is visible to viewer'
);
reset role;

insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-000000000302', '00000000-0000-0000-0000-000000000305');

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000302","role":"authenticated"}';
select is_empty(
  $$select id from public.requests where id = '00000000-0000-0000-0000-000000000322'$$,
  'n08_blocked_dir1: viewer does not see request from user they blocked'
);
reset role;

delete from public.blocks;
insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-000000000305', '00000000-0000-0000-0000-000000000302');

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000302","role":"authenticated"}';
select is_empty(
  $$select id from public.requests where id = '00000000-0000-0000-0000-000000000322'$$,
  'n08_blocked_dir2: viewer does not see request from user who blocked them'
);
reset role;

-- suspended viewer sees zero requests
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000303","role":"authenticated"}';
select is_empty(
  $$select id from public.requests$$,
  'n05_suspended_select: suspended user reads zero requests'
);
reset role;

-- Decision 2A-2: suspended requester's open request is hidden from browse, visible again when unsuspended
delete from public.blocks;
update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000305';

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000302","role":"authenticated"}';
select is_empty(
  $$select id from public.requests where id = '00000000-0000-0000-0000-000000000322'$$,
  'n08_suspended_requester_hidden: viewer does not see open request of suspended requester'
);
reset role;

update public.profiles
   set is_suspended = false
 where id = '00000000-0000-0000-0000-000000000305';

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000302","role":"authenticated"}';
select ok(
  exists (select 1 from public.requests where id = '00000000-0000-0000-0000-000000000322'),
  'n08_unsuspended_requester_visible: viewer sees open request again once requester is unsuspended'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000301","role":"authenticated"}';
select ok(
  exists (select 1 from public.requests where id = '00000000-0000-0000-0000-000000000321'),
  'n08_requester_sees_own: requester still sees their own request'
);
reset role;

-- 2B-1 Commit 3: open request past expires_at is hidden from other users, visible to requester & booking tutor
update public.requests
   set expires_at = now() - interval '1 minute'
 where id = '00000000-0000-0000-0000-000000000322';

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000302","role":"authenticated"}';
select is_empty(
  $$select id from public.requests where id = '00000000-0000-0000-0000-000000000322'$$,
  'browse_expired_hidden: open request past expires_at is hidden from other viewers'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000305","role":"authenticated"}';
select ok(
  exists (select 1 from public.requests where id = '00000000-0000-0000-0000-000000000322'),
  'browse_expired_owner_sees: requester still sees own expired open request'
);
reset role;

-- Booking tutor still reads claimed request even when expires_at is in the past
insert into public.bookings (request_id, requester_id, tutor_id, status)
values (
  '00000000-0000-0000-0000-000000000321',
  '00000000-0000-0000-0000-000000000301',
  '00000000-0000-0000-0000-000000000302',
  'confirmed'
);
update public.requests
   set expires_at = now() - interval '1 minute'
 where id = '00000000-0000-0000-0000-000000000321';

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000302","role":"authenticated"}';
select ok(
  exists (select 1 from public.requests where id = '00000000-0000-0000-0000-000000000321'),
  'browse_expired_booking_tutor_sees: booking tutor still reads request past expires_at'
);
reset role;

select * from finish();
rollback;
