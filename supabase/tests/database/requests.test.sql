-- PRD §3, §5. Proves N-01, N-05, N-08, N-13, R-02 for requests and request_subjects.
begin;
select plan(20);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000301', 'req-owner@example.test'),
  ('00000000-0000-0000-0000-000000000302', 'viewer@example.test'),
  ('00000000-0000-0000-0000-000000000303', 'suspended@example.test'),
  ('00000000-0000-0000-0000-000000000304', 'ineligible@example.test'),
  ('00000000-0000-0000-0000-000000000305', 'blocked-peer@example.test');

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

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000304","role":"authenticated"}';
select throws_ok(
  $$insert into public.requests (requester_id, description)
    values ('00000000-0000-0000-0000-000000000304', 'Need help')$$,
  '42501', null,
  'ineligible_denied: unconfirmed user cannot insert request (N-01)'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000303","role":"authenticated"}';
select throws_ok(
  $$insert into public.requests (requester_id, description)
    values ('00000000-0000-0000-0000-000000000303', 'Need help')$$,
  '42501', null,
  'suspended_denied: suspended user cannot insert request (N-05)'
);
reset role;

-- N-13: client-supplied expires_at is ignored (set to created_at + 7 days)
insert into public.requests (id, requester_id, description, expires_at)
values (
  '00000000-0000-0000-0000-000000000321',
  '00000000-0000-0000-0000-000000000301',
  'Req 1',
  now() + interval '365 days'
);

select is(
  (select expires_at from public.requests where id = '00000000-0000-0000-0000-000000000321'),
  (select created_at + interval '7 days' from public.requests where id = '00000000-0000-0000-0000-000000000321'),
  'n13_expires_at: ignores client expires_at and sets created_at + 7 days'
);

-- N-13: 5 open requests allowed, 6th rejected
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000301","role":"authenticated"}';

insert into public.requests (requester_id, description) values
  ('00000000-0000-0000-0000-000000000301', 'Req 2'),
  ('00000000-0000-0000-0000-000000000301', 'Req 3'),
  ('00000000-0000-0000-0000-000000000301', 'Req 4'),
  ('00000000-0000-0000-0000-000000000301', 'Req 5');

select throws_ok(
  $$insert into public.requests (requester_id, description)
    values ('00000000-0000-0000-0000-000000000301', 'Req 6')$$,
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
  $$insert into public.requests (requester_id, description)
    values ('00000000-0000-0000-0000-000000000301', 'Req 6 after cancel')$$,
  'n13_cap_open_only: cap counts only open requests'
);

select lives_ok(
  $$insert into public.request_subjects (request_id, subject_id)
    values ('00000000-0000-0000-0000-000000000321', '00000000-0000-0000-0000-000000000311')$$,
  'request_subjects: requester can attach subject to own request'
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

-- viewer sees non-blocked open request
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000302","role":"authenticated"}';
select ok(
  exists (select 1 from public.requests where id = '00000000-0000-0000-0000-000000000322'),
  'n08_visible: non-blocked open request is visible to viewer'
);
reset role;

-- direction 1: viewer blocks requester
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

-- direction 2: requester blocks viewer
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

-- non-requester cannot insert into request_subjects for someone else's request
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000302","role":"authenticated"}';
select throws_ok(
  $$insert into public.request_subjects (request_id, subject_id)
    values ('00000000-0000-0000-0000-000000000322', '00000000-0000-0000-0000-000000000311')$$,
  '42501', null,
  'request_subjects: non-requester cannot attach subject to another user request'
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

select * from finish();
rollback;
