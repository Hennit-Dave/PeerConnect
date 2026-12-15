-- PRD §12 (Phase 2). Proves N-01, N-05, L-13, DB-03 for blocks.
begin;
select plan(15);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000201', 'fixture-blocker@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000202', 'fixture-blocked@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000203', 'fixture-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000204', 'fixture-ineligible@pgtap.invalid');

update public.profiles
   set age_eligibility_confirmed = true
 where id in (
   '00000000-0000-0000-0000-000000000201',
   '00000000-0000-0000-0000-000000000202',
   '00000000-0000-0000-0000-000000000203'
 );
update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000203';

select ok(
  (select relrowsecurity from pg_class where oid = 'public.blocks'::regclass),
  'rls_enabled: blocks has RLS on'
);

set local role anon;
select throws_ok(
  $$select id from public.blocks$$,
  '42501', null,
  'anon_denied: anon cannot select blocks'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000203","role":"authenticated"}';
select throws_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000202')$$,
  '42501', null,
  'suspended_denied: suspended user cannot insert block'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000204","role":"authenticated"}';
select throws_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-000000000204', '00000000-0000-0000-0000-000000000202')$$,
  '42501', null,
  'ineligible_denied: unconfirmed user cannot insert block (N-01)'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000201","role":"authenticated"}';

select throws_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000201')$$,
  '42501', null,
  'identity_pin: cannot insert block with forged blocker_id'
);

select throws_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000201')$$,
  '23514', null,
  'constraints_reject: cannot block self'
);

select lives_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000202')$$,
  'allowed_path: eligible user inserts block'
);

select throws_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000202')$$,
  '23505', null,
  'l13_unique: duplicate (blocker_id, blocked_id) rejected'
);

select is(
  (select count(*) from public.blocks),
  1::bigint,
  'allowed_path: blocker sees own block row'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000202","role":"authenticated"}';
select is_empty(
  $$select id from public.blocks$$,
  'privacy: blocked user cannot see blocks targeting them'
);
reset role;

-- SEC-C02: the remaining wrong callers.
set local role anon;
select throws_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000202')$$,
  '42501', null, 'anon_insert: a signed-out visitor cannot block'
);
reset role;

set local role authenticated;
set local request.jwt.claims to '{"role":"authenticated"}';
select throws_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000204')$$,
  '42501', null, 'n05_no_user: a token without a user cannot block'
);
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000201","role":"authenticated"}';
select throws_ok(
  $$insert into public.blocks (blocker_id, blocked_id)
    values ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-0000000002ff')$$,
  '23503', null, 'unknown_person: the blocked person must exist'
);
reset role;

insert into public.blocks (blocker_id, blocked_id) values
  ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000202');
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000203","role":"authenticated"}';
select is_empty(
  $$select id from public.blocks$$,
  'n05_suspended_reads: a suspended blocker reads no block row, not even their own'
);
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000204","role":"authenticated"}';
select is_empty(
  $$select id from public.blocks$$, 'privacy_stranger: a third person sees no block row'
);
reset role;

select * from finish();
rollback;
