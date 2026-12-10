-- PRD §1, §2. Proves L-14, N-04, N-05 for handle_new_user metadata pre-fill.
begin;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data) values
  (
    '00000000-0000-0000-0000-000000000101',
    'fixture-fullname@pgtap.invalid',
    '{"full_name":"  Ada Lovelace  ","avatar_url":"https://example.test/a.png"}'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000102',
    'fixture-nameonly@pgtap.invalid',
    '{"name":"  Grace Hopper  "}'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000103',
    'fixture-both@pgtap.invalid',
    '{"full_name":"Ada Lovelace","name":"A. Lovelace"}'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000104',
    'fixture-nometa@pgtap.invalid',
    null
  ),
  (
    '00000000-0000-0000-0000-000000000105',
    'fixture-blank@pgtap.invalid',
    '{"full_name":"   \t\n  "}'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000106',
    'fixture-longname@pgtap.invalid',
    jsonb_build_object('full_name', repeat('é', 125))
  );

select is(
  (select full_name from public.profiles where id = '00000000-0000-0000-0000-000000000101'),
  'Ada Lovelace',
  'copies trimmed full_name from auth metadata'
);

select is(
  (select full_name from public.profiles where id = '00000000-0000-0000-0000-000000000102'),
  'Grace Hopper',
  'falls back to trimmed name when full_name is absent'
);

select is(
  (select full_name from public.profiles where id = '00000000-0000-0000-0000-000000000103'),
  'Ada Lovelace',
  'prefers full_name when both full_name and name are present'
);

select is(
  (select full_name from public.profiles where id = '00000000-0000-0000-0000-000000000104'),
  null,
  'leaves full_name null when metadata is absent'
);

select is(
  (select full_name from public.profiles where id = '00000000-0000-0000-0000-000000000105'),
  null,
  'stores null when metadata name is whitespace only'
);

select is(
  (select char_length(full_name) from public.profiles where id = '00000000-0000-0000-0000-000000000106'),
  100,
  'caps full_name to 100 characters without splitting multi-byte characters'
);

select is(
  (select age_eligibility_confirmed from public.profiles where id = '00000000-0000-0000-0000-000000000101'),
  false,
  'keeps age_eligibility_confirmed false on new metadata user'
);

select is(
  (select policy_accepted_at from public.profiles where id = '00000000-0000-0000-0000-000000000101'),
  null,
  'keeps policy_accepted_at null on new metadata user'
);

select * from finish();
rollback;
