-- PRD §1, §2. Proves N-04, N-05, DB-08, DB-09, DB-10 for profiles and get_own_eligibility.
begin;
select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'fixture-alice@pgtap.invalid'),
  ('00000000-0000-0000-0000-0000000000b1', 'fixture-bob@pgtap.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'fixture-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-0000000000e1', 'fixture-erin@pgtap.invalid');

select ok(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'rls_enabled: profiles has RLS on'
);

update public.profiles
   set age_eligibility_confirmed = true
 where id in (
   '00000000-0000-0000-0000-0000000000a1',
   '00000000-0000-0000-0000-0000000000b1',
   '00000000-0000-0000-0000-0000000000c1'
 );

update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-0000000000c1';

-- anon denied
set local role anon;
select throws_ok(
  $$select id from public.profiles$$,
  '42501',
  null,
  'anon_denied: anon cannot select profiles'
);
reset role;

-- suspended denied
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is_empty(
  $$select id from public.profiles$$,
  'suspended_denied: suspended user reads zero profile rows'
);
reset role;

-- protected columns
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select throws_ok(
  $$update public.profiles set is_suspended = true
    where id = '00000000-0000-0000-0000-0000000000a1'$$,
  '42501',
  null,
  'protected_columns: client cannot update is_suspended'
);

select throws_ok(
  $$update public.profiles set avg_rating = 5
    where id = '00000000-0000-0000-0000-0000000000a1'$$,
  '42501',
  null,
  'protected_columns: client cannot update avg_rating'
);

select throws_ok(
  $$update public.profiles set rating_count = 99
    where id = '00000000-0000-0000-0000-0000000000a1'$$,
  '42501',
  null,
  'protected_columns: client cannot update rating_count'
);

select throws_ok(
  $$update public.profiles set policy_accepted_at = now()
    where id = '00000000-0000-0000-0000-0000000000a1'$$,
  '42501',
  null,
  'protected_columns: client cannot update policy_accepted_at'
);

-- policy_accepted_at set by trigger on false→true (erin starts false)
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}';

select lives_ok(
  $$update public.profiles set age_eligibility_confirmed = true
    where id = '00000000-0000-0000-0000-0000000000e1'$$,
  'allowed_path: false to true eligibility update succeeds'
);

reset role;
select ok(
  (select policy_accepted_at is not null from public.profiles
   where id = '00000000-0000-0000-0000-0000000000e1'),
  'policy_accepted_at set by trigger'
);

-- false-to-true only: cannot go true → false
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated"}';
select throws_ok(
  $$update public.profiles set age_eligibility_confirmed = false
    where id = '00000000-0000-0000-0000-0000000000e1'$$,
  'P0001',
  'not_allowed',
  'false_to_true_only: cannot clear age_eligibility_confirmed'
);
reset role;

-- get_own_eligibility returns own row
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(
  (select age_eligibility_confirmed from public.get_own_eligibility()),
  true,
  'get_own_eligibility returns own age_eligibility_confirmed'
);
select ok(
  (select policy_accepted_at is not null from public.get_own_eligibility()),
  'get_own_eligibility returns own policy_accepted_at'
);

-- anon cannot execute get_own_eligibility
set local role anon;
select throws_ok(
  $$select * from public.get_own_eligibility()$$,
  '42501',
  null,
  'get_own_eligibility: anon denied'
);
reset role;

-- DB-10: gated columns not selectable via grant
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok(
  $$select age_eligibility_confirmed from public.profiles
    where id = '00000000-0000-0000-0000-0000000000a1'$$,
  '42501',
  null,
  'db10: age_eligibility_confirmed not in select grant'
);
select throws_ok(
  $$select is_suspended from public.profiles
    where id = '00000000-0000-0000-0000-0000000000b1'$$,
  '42501',
  null,
  'db10: is_suspended not in select grant'
);
select throws_ok(
  $$select policy_accepted_at from public.profiles
    where id = '00000000-0000-0000-0000-0000000000a1'$$,
  '42501',
  null,
  'db10: policy_accepted_at not in select grant'
);

-- allowed select of public columns
select lives_ok(
  $$select id, full_name, school_name, bio, avg_rating, rating_count
    from public.profiles
    where id = '00000000-0000-0000-0000-0000000000b1'$$,
  'allowed_path: public columns selectable'
);
reset role;

-- PRD §12: the suspended screen rests on this pair. The own profile reads back empty (above,
-- suspended_denied) while the eligibility gate still answers, so the two never send a person in
-- circles.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select results_eq(
  $$select age_eligibility_confirmed, policy_accepted_at is not null
      from public.get_own_eligibility()$$,
  $$values (true, true)$$,
  'signal_gate: a suspended user still gets their own eligibility answer, and one row only'
);
select is_empty(
  $$update public.profiles set full_name = 'Changed'
     where id = '00000000-0000-0000-0000-0000000000c1' returning id$$,
  'signal_update: a suspended user cannot change their own profile'
);
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select isnt_empty(
  $$select id from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'$$,
  'signal_active: an active user always reads their own row, so an empty answer means suspended'
);
select is_empty(
  $$update public.profiles set full_name = 'Forged'
     where id = '00000000-0000-0000-0000-0000000000b1' returning id$$,
  'forged_id: a user cannot change someone else''s profile'
);
set local request.jwt.claims to '{"role":"authenticated"}';
select is_empty(
  $$select * from public.get_own_eligibility()$$,
  'signal_no_user: a token without a user gets no eligibility row'
);
reset role;

select * from finish();
rollback;
