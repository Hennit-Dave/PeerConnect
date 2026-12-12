-- PRD §2. Proves N-05, DB-03 identity pin, DB-06 delete own for user_subjects.
begin;
select plan(7);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'fixture-alice@pgtap.invalid'),
  ('00000000-0000-0000-0000-0000000000b1', 'fixture-bob@pgtap.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'fixture-suspended@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true;
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-0000000000c1';

insert into public.subjects (id, name, normalized_name)
values ('00000000-0000-0000-0000-0000000000d1', 'Physics', 'physics');

select ok(
  (select relrowsecurity from pg_class where oid = 'public.user_subjects'::regclass),
  'rls_enabled: user_subjects has RLS on'
);

set local role anon;
select throws_ok(
  $$select id from public.user_subjects$$,
  '42501',
  null,
  'anon_denied: anon cannot select user_subjects'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select throws_ok(
  $$insert into public.user_subjects (user_id, subject_id, role)
    values ('00000000-0000-0000-0000-0000000000c1',
            '00000000-0000-0000-0000-0000000000d1', 'tutor')$$,
  '42501',
  null,
  'suspended_denied: suspended user cannot insert user_subjects'
);
-- RLS may filter rather than 42501 for insert with check failure - if so adjust.
-- Actually WITH CHECK failure raises 42501 or returns error. Good.
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select throws_ok(
  $$insert into public.user_subjects (user_id, subject_id, role)
    values ('00000000-0000-0000-0000-0000000000b1',
            '00000000-0000-0000-0000-0000000000d1', 'tutor')$$,
  '42501',
  null,
  'identity_pin: cannot insert user_subjects for another user'
);

select lives_ok(
  $$insert into public.user_subjects (user_id, subject_id, role)
    values ('00000000-0000-0000-0000-0000000000a1',
            '00000000-0000-0000-0000-0000000000d1', 'seeking')$$,
  'allowed_path: own user_subjects insert'
);

select lives_ok(
  $$delete from public.user_subjects
    where user_id = '00000000-0000-0000-0000-0000000000a1'
      and subject_id = '00000000-0000-0000-0000-0000000000d1'$$,
  'allowed_path: own user_subjects delete'
);
reset role;

select is(
  (select count(*) from public.user_subjects
   where user_id = '00000000-0000-0000-0000-0000000000a1'),
  0::bigint,
  'delete removed the row'
);

select * from finish();
rollback;
