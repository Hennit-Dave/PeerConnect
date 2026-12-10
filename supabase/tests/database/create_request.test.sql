-- PRD §3, §4. Proves N-01, N-05, N-13, N-21 for create_request.
begin;
select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000801', 'fixture-alice@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000802', 'fixture-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000803', 'fixture-ineligible@pgtap.invalid');

update public.profiles
   set age_eligibility_confirmed = true
 where id in ('00000000-0000-0000-0000-000000000801', '00000000-0000-0000-0000-000000000802');
update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000802';

insert into public.subjects (id, name, normalized_name) values
  ('00000000-0000-0000-0000-000000000811', 'Subject One', 'subject one'),
  ('00000000-0000-0000-0000-000000000812', 'Subject Two', 'subject two'),
  ('00000000-0000-0000-0000-000000000813', 'Subject Three', 'subject three'),
  ('00000000-0000-0000-0000-000000000814', 'Subject Four', 'subject four'),
  ('00000000-0000-0000-0000-000000000815', 'Subject Five', 'subject five'),
  ('00000000-0000-0000-0000-000000000816', 'Subject Six', 'subject six');

-- anon denied
set local role anon;
select throws_ok(
  $$select public.create_request('Need help with physics', '[]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[])$$,
  '42501', null,
  'anon_denied: anon cannot execute create_request'
);
reset role;

-- ineligible caller
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000803","role":"authenticated"}';
select throws_ok(
  $$select public.create_request('Need help with physics', '[]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[])$$,
  'P0001', 'not_allowed',
  'n01_ineligible: unconfirmed user gets not_allowed'
);
reset role;

-- suspended caller
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000802","role":"authenticated"}';
select throws_ok(
  $$select public.create_request('Need help with physics', '[]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[])$$,
  'P0001', 'not_allowed',
  'n05_suspended: suspended user gets not_allowed'
);
reset role;

-- Validation checks as eligible user alice
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000801","role":"authenticated"}';

select throws_ok(
  $$select public.create_request('   ', '[]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[])$$,
  'P0001', 'invalid_description',
  'desc_blank: whitespace-only description rejected'
);
select throws_ok(
  $$select public.create_request('Too short', '[]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[])$$,
  'P0001', 'invalid_description',
  'desc_under_10: description under 10 chars rejected'
);
select throws_ok(
  $$select public.create_request(repeat('a', 501), '[]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[])$$,
  'P0001', 'invalid_description',
  'desc_over_500: description over 500 chars rejected'
);
select throws_ok(
  $$select public.create_request('Valid description text', '[]'::jsonb, '{}'::uuid[])$$,
  'P0001', 'no_subjects',
  'subjects_empty: zero subjects rejected'
);
select throws_ok(
  $$select public.create_request(
      'Valid description text',
      '[]'::jsonb,
      array[
        '00000000-0000-0000-0000-000000000811',
        '00000000-0000-0000-0000-000000000812',
        '00000000-0000-0000-0000-000000000813',
        '00000000-0000-0000-0000-000000000814',
        '00000000-0000-0000-0000-000000000815',
        '00000000-0000-0000-0000-000000000816'
      ]::uuid[]
    )$$,
  'P0001', 'invalid_subject',
  'subjects_over_5: six distinct subjects rejected'
);
select throws_ok(
  $$select public.create_request('Valid description text', '[]'::jsonb, array['00000000-0000-0000-0000-000000000899']::uuid[])$$,
  'P0001', 'invalid_subject',
  'subjects_unknown: unknown subject id rejected'
);

-- Time range validation
select throws_ok(
  $$select public.create_request('Valid description text', '[{"start":"2030-01-01T10:00:00Z"}]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[])$$,
  'P0001', 'invalid_times',
  'times_bad_shape: wrong object keys rejected'
);
select throws_ok(
  $$select public.create_request('Valid description text', '[{"start_utc":"2030-01-01T12:00:00Z","end_utc":"2030-01-01T11:00:00Z"}]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[])$$,
  'P0001', 'invalid_times',
  'times_end_before_start: end <= start rejected'
);
select throws_ok(
  $$select public.create_request('Valid description text', '[{"start_utc":"2020-01-01T10:00:00Z","end_utc":"2020-01-01T11:00:00Z"}]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[])$$,
  'P0001', 'invalid_times',
  'times_in_past: start in the past rejected'
);
select throws_ok(
  $$select public.create_request(
      'Valid description text',
      '[
        {"start_utc":"2030-01-01T10:00:00Z","end_utc":"2030-01-01T11:00:00Z"},
        {"start_utc":"2030-01-02T10:00:00Z","end_utc":"2030-01-02T11:00:00Z"},
        {"start_utc":"2030-01-03T10:00:00Z","end_utc":"2030-01-03T11:00:00Z"},
        {"start_utc":"2030-01-04T10:00:00Z","end_utc":"2030-01-04T11:00:00Z"}
      ]'::jsonb,
      array['00000000-0000-0000-0000-000000000811']::uuid[]
    )$$,
  'P0001', 'invalid_times',
  'times_over_3: four time ranges rejected'
);

-- Confirm zero partial rows written by any failing call above
select is(
  (select count(*) from public.requests where requester_id = '00000000-0000-0000-0000-000000000801'),
  0::bigint,
  'atomicity: failed create_request calls leave zero partial rows'
);

-- Valid call with empty times + duplicate subject ids deduped
select lives_ok(
  $$select public.create_request(
      '  Need help with linear algebra  ',
      '[]'::jsonb,
      array['00000000-0000-0000-0000-000000000811', '00000000-0000-0000-0000-000000000811']::uuid[]
    )$$,
  'allowed_empty_times_dedup: empty preferred_times accepted and duplicate subjects deduped'
);

-- Valid call with non-UTC offset normalized to UTC Z
select lives_ok(
  $$select public.create_request(
      'Need help with thermodynamics problems',
      '[{"start_utc":"2030-06-01T14:00:00+02:00","end_utc":"2030-06-01T15:30:00+02:00"}]'::jsonb,
      array['00000000-0000-0000-0000-000000000811', '00000000-0000-0000-0000-000000000812']::uuid[]
    )$$,
  'allowed_with_times: valid preferred_times accepted'
);

select is(
  (select count(*) from public.request_subjects rs
     join public.requests r on r.id = rs.request_id
    where r.requester_id = '00000000-0000-0000-0000-000000000801'
      and r.description = 'Need help with linear algebra'),
  1::bigint,
  'dedup_count: duplicate subject ids stored as 1 request_subjects row'
);

select is(
  (select preferred_times->0->>'start_utc' from public.requests
    where requester_id = '00000000-0000-0000-0000-000000000801'
      and description = 'Need help with thermodynamics problems'),
  '2030-06-01T12:00:00Z',
  'times_normalized_utc: offset timestamp normalized to UTC ISO string'
);

select ok(
  (select expires_at = created_at + interval '7 days' from public.requests
    where requester_id = '00000000-0000-0000-0000-000000000801'
      and description = 'Need help with thermodynamics problems'),
  'n13_expires_at: create_request sets expires_at = created_at + 7 days'
);

-- Reach 5 open requests, 6th hits request_cap_reached
select public.create_request('Open request number 3', '[]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[]);
select public.create_request('Open request number 4', '[]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[]);
select public.create_request('Open request number 5', '[]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[]);

select throws_ok(
  $$select public.create_request('Open request number 6', '[]'::jsonb, array['00000000-0000-0000-0000-000000000811']::uuid[])$$,
  'P0001', 'request_cap_reached',
  'n13_cap: sixth open request via create_request raises request_cap_reached'
);

-- Direct client INSERT denied on both tables
select throws_ok(
  $$insert into public.requests (requester_id, description) values ('00000000-0000-0000-0000-000000000801', 'Direct bypass')$$,
  '42501', null,
  'direct_requests_insert_denied: client cannot insert directly into requests'
);
select throws_ok(
  $$insert into public.request_subjects (request_id, subject_id) values ('00000000-0000-0000-0000-000000000801', '00000000-0000-0000-0000-000000000811')$$,
  '42501', null,
  'direct_request_subjects_insert_denied: client cannot insert directly into request_subjects'
);
reset role;

select * from finish();
rollback;
