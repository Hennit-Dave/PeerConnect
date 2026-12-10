-- PRD §2. Proves L-13 (normalized_name unique), N-05, N-21 for subjects.
begin;
select plan(6);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'fixture-alice@pgtap.invalid'),
  ('00000000-0000-0000-0000-0000000000c1', 'fixture-suspended@pgtap.invalid');

update public.profiles
   set age_eligibility_confirmed = true
 where id in (
   '00000000-0000-0000-0000-0000000000a1',
   '00000000-0000-0000-0000-0000000000c1'
 );
update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-0000000000c1';

select ok(
  (select relrowsecurity from pg_class where oid = 'public.subjects'::regclass),
  'rls_enabled: subjects has RLS on'
);

set local role anon;
select throws_ok(
  $$select id from public.subjects$$,
  '42501',
  null,
  'anon_denied: anon cannot select subjects'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is_empty(
  $$select id from public.subjects$$,
  'suspended_denied: suspended user reads zero subjects'
);
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select lives_ok(
  $$insert into public.subjects (name, normalized_name)
    values ('PgTap Synthetic Subject 00a1', 'PgTap Synthetic Subject 00a1')
    returning normalized_name$$,
  'allowed_path: active user can insert a subject'
);

select is(
  (select normalized_name from public.subjects where name = 'PgTap Synthetic Subject 00a1' limit 1),
  'pgtap synthetic subject 00a1',
  'normalize: normalized_name stored lowercase trimmed'
);

select throws_ok(
  $$insert into public.subjects (name, normalized_name)
    values ('PgTap Synthetic Subject 00a1 Dup', 'pgtap synthetic subject 00a1')$$,
  '23505',
  null,
  'constraints_reject: normalized_name unique'
);
reset role;

select * from finish();
rollback;
