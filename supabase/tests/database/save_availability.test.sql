-- PRD §7. Proves N-05, N-09, N-20, DB-12, DB-16.
-- day_of_week 0 = Sunday (DB-16). Pinned times are passed only to private.materialize_slots.
begin;
select plan(55);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000d101', 'fixture-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000d102', 'fixture-other-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000d103', 'fixture-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000d104', 'fixture-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000d105', 'fixture-unconfirmed@pgtap.invalid');

update public.profiles
   set age_eligibility_confirmed = true
 where id <> '00000000-0000-0000-0000-00000000d105';

update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000d104';

-- 1-2. anon cannot execute either public function.
set local role anon;
select throws_ok(
  $$select public.save_availability('UTC', '[]'::jsonb)$$,
  '42501', null,
  'anon cannot execute save_availability'
);
select throws_ok(
  $$select public.materialize_availability_slots()$$,
  '42501', null,
  'anon cannot execute materialize_availability_slots'
);
reset role;

-- 3. authenticated cannot execute the nightly wrapper.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000d101","role":"authenticated"}';
select throws_ok(
  $$select public.materialize_availability_slots()$$,
  '42501', null,
  'authenticated cannot execute materialize_availability_slots'
);

-- 4-5. Suspended and unconfirmed callers are refused.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000d104","role":"authenticated"}';
select throws_ok(
  $$select public.save_availability('UTC', '[]'::jsonb)$$,
  'P0001', 'not_allowed',
  'suspended tutor cannot save availability'
);

set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000d105","role":"authenticated"}';
select throws_ok(
  $$select public.save_availability('UTC', '[]'::jsonb)$$,
  'P0001', 'not_allowed',
  'unconfirmed tutor cannot save availability'
);

-- 6-18. Validation. One refusal per rule.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000d101","role":"authenticated"}';

select throws_ok(
  $$select public.save_availability('Not/AZone', '[]'::jsonb)$$,
  'P0001', 'invalid_timezone',
  'unknown time zone is rejected'
);
select throws_ok(
  $$select public.save_availability('', '[]'::jsonb)$$,
  'P0001', 'invalid_timezone',
  'empty time zone is rejected'
);
select throws_ok(
  $$select public.save_availability(repeat('A', 101), '[]'::jsonb)$$,
  'P0001', 'invalid_timezone',
  'time zone longer than 100 characters is rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', '{"day_of_week":1}'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'a non-array ranges value is rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', '[{"day_of_week":"1","start":"14:00","end":"15:00"}]'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'a non-numeric day_of_week is rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', '[{"day_of_week":7,"start":"14:00","end":"15:00"}]'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'day_of_week outside 0 to 6 is rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', '[{"day_of_week":1,"start":"14:00","end":"2pm"}]'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'a time that is not HH:MM is rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', '[{"day_of_week":1,"start":"14:10","end":"15:10"}]'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'minutes that are not a multiple of 15 are rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', '[{"day_of_week":1,"start":"15:00","end":"14:00"}]'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'an end time that is not after the start is rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', '[{"day_of_week":1,"start":"14:00","end":"14:45"}]'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'a range shorter than 60 minutes is rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', '[
    {"day_of_week":1,"start":"08:00","end":"09:00"},
    {"day_of_week":1,"start":"10:00","end":"11:00"},
    {"day_of_week":1,"start":"12:00","end":"13:00"},
    {"day_of_week":1,"start":"14:00","end":"15:00"}
  ]'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'more than 3 ranges on one day are rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', (
    select jsonb_agg(jsonb_build_object('day_of_week', d, 'start', s, 'end', e))
    from (
      select d, s, e
      from generate_series(0, 6) as d
      cross join (values ('08:00', '09:00'), ('10:00', '11:00'), ('12:00', '13:00')) as v(s, e)
      union all
      select 0, '14:00', '15:00'
    ) as extra
  ))$$,
  'P0001', 'invalid_ranges',
  'more than 21 ranges are rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', '[
    {"day_of_week":1,"start":"14:00","end":"16:00"},
    {"day_of_week":1,"start":"15:00","end":"17:00"}
  ]'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'overlapping ranges on one day are rejected'
);
select throws_ok(
  $$select public.save_availability('UTC', '[
    {"day_of_week":1,"start":"14:00","end":"15:00"},
    {"day_of_week":1,"start":"15:00","end":"16:00"}
  ]'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'ranges that touch on one day are rejected'
);

-- 19-20. An empty array clears the template.
select lives_ok(
  $$select public.save_availability('UTC', '[]'::jsonb)$$,
  'an empty range list is valid'
);
select is(
  (select count(*) from public.availability_templates
    where tutor_id = '00000000-0000-0000-0000-00000000d101'),
  0::bigint,
  'an empty range list clears the template'
);

-- 21-22. Twenty-one ranges are the last accepted total.
select lives_ok(
  $$select public.save_availability('UTC', (
    select jsonb_agg(jsonb_build_object('day_of_week', d, 'start', s, 'end', e))
    from generate_series(0, 6) as d
    cross join (values ('08:00', '09:00'), ('10:00', '11:00'), ('12:00', '13:00')) as v(s, e)
  ))$$,
  'twenty-one ranges are accepted'
);
select is(
  (select count(*) from public.availability_templates
    where tutor_id = '00000000-0000-0000-0000-00000000d101'),
  21::bigint,
  'twenty-one ranges are stored'
);

reset role;
delete from public.availability_slots
 where tutor_id = '00000000-0000-0000-0000-00000000d101';
delete from public.availability_templates
 where tutor_id = '00000000-0000-0000-0000-00000000d101';

-- 23-26. 14:00-17:00 splits into three hours, and a second run inserts nothing.
insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
values ('00000000-0000-0000-0000-00000000d101', 1, '14:00', '17:00', 'America/Chicago');

select is(
  private.materialize_slots('00000000-0000-0000-0000-00000000d101', '2027-03-01 00:00+00'),
  6,
  '14:00 to 17:00 on two Mondays inserts six slots'
);
select is(
  private.materialize_slots('00000000-0000-0000-0000-00000000d101', '2027-03-01 00:00+00'),
  0,
  'a second materialize inserts nothing'
);
select is(
  (select count(*) from public.availability_slots
    where tutor_id = '00000000-0000-0000-0000-00000000d101'),
  6::bigint,
  'the slot count stays at six after the second run'
);
select is(
  (select array_agg(start_utc order by start_utc)
     from public.availability_slots
    where tutor_id = '00000000-0000-0000-0000-00000000d101'
      and start_utc >= '2027-03-01 00:00+00'
      and start_utc < '2027-03-02 00:00+00'),
  array[
    '2027-03-01 20:00:00+00',
    '2027-03-01 21:00:00+00',
    '2027-03-01 22:00:00+00'
  ]::timestamptz[],
  '14:00 to 17:00 yields three hourly slots'
);

delete from public.availability_slots
 where tutor_id = '00000000-0000-0000-0000-00000000d101';
delete from public.availability_templates
 where tutor_id = '00000000-0000-0000-0000-00000000d101';

-- 27-28. A 2.5 hour range drops the leftover half hour.
insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
values ('00000000-0000-0000-0000-00000000d101', 1, '14:00', '16:30', 'America/Chicago');

select is(
  private.materialize_slots('00000000-0000-0000-0000-00000000d101', '2027-03-01 00:00+00'),
  4,
  '14:00 to 16:30 inserts two slots on each of two Mondays'
);
select is(
  (select array_agg(start_utc order by start_utc)
     from public.availability_slots
    where tutor_id = '00000000-0000-0000-0000-00000000d101'
      and start_utc >= '2027-03-01 00:00+00'
      and start_utc < '2027-03-02 00:00+00'),
  array[
    '2027-03-01 20:00:00+00',
    '2027-03-01 21:00:00+00'
  ]::timestamptz[],
  '14:00 to 16:30 yields two hourly slots'
);

delete from public.availability_slots
 where tutor_id = '00000000-0000-0000-0000-00000000d101';
delete from public.availability_templates
 where tutor_id = '00000000-0000-0000-0000-00000000d101';

-- 29-30. Daylight saving: Monday 09:00 America/New_York, pinned at 2027-03-08.
-- Confirmed in psql: 2027-03-08 14:00+00 (EST) and 2027-03-15 13:00+00 (EDT).
insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
values ('00000000-0000-0000-0000-00000000d101', 1, '09:00', '10:00', 'America/New_York');

select is(
  private.materialize_slots('00000000-0000-0000-0000-00000000d101', '2027-03-08 00:00+00'),
  2,
  'daylight-saving window inserts exactly two Monday slots'
);
select is(
  (select array_agg(start_utc order by start_utc)
     from public.availability_slots
    where tutor_id = '00000000-0000-0000-0000-00000000d101'),
  array[
    '2027-03-08 14:00:00+00',
    '2027-03-15 13:00:00+00'
  ]::timestamptz[],
  'local 09:00 is 14:00 UTC before the change and 13:00 UTC after'
);

delete from public.availability_slots
 where tutor_id = '00000000-0000-0000-0000-00000000d101';
delete from public.availability_templates
 where tutor_id = '00000000-0000-0000-0000-00000000d101';

-- 31-33. A booked 14:00-15:00 blocks a new 14:30-15:30 slot on that Monday.
insert into public.availability_slots (id, tutor_id, start_utc, end_utc, is_booked)
values (
  '00000000-0000-0000-0000-00000000d201',
  '00000000-0000-0000-0000-00000000d101',
  '2027-03-01 20:00:00+00',
  '2027-03-01 21:00:00+00',
  true
);
insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
values ('00000000-0000-0000-0000-00000000d101', 1, '14:30', '15:30', 'America/Chicago');

select is(
  private.materialize_slots('00000000-0000-0000-0000-00000000d101', '2027-03-01 00:00+00'),
  1,
  'only the Monday that does not overlap a booking is inserted'
);
select is(
  (select count(*) from public.availability_slots
    where tutor_id = '00000000-0000-0000-0000-00000000d101'
      and id <> '00000000-0000-0000-0000-00000000d201'
      and tstzrange(start_utc, end_utc) && tstzrange('2027-03-01 20:00+00', '2027-03-01 21:00+00')),
  0::bigint,
  'no new slot overlaps the booked hour'
);
select is(
  (select is_booked from public.availability_slots
    where id = '00000000-0000-0000-0000-00000000d201'),
  true,
  'the booked slot is still booked'
);

delete from public.availability_slots
 where tutor_id in (
   '00000000-0000-0000-0000-00000000d101',
   '00000000-0000-0000-0000-00000000d102'
 );
delete from public.availability_templates
 where tutor_id in (
   '00000000-0000-0000-0000-00000000d101',
   '00000000-0000-0000-0000-00000000d102'
 );

-- 34-42. Replace semantics keep booked and past rows, and leave the other tutor alone.
insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
values
  ('00000000-0000-0000-0000-00000000d101', 1, '09:00', '10:00', 'UTC'),
  ('00000000-0000-0000-0000-00000000d102', 3, '11:00', '12:00', 'UTC');

insert into public.availability_slots (id, tutor_id, start_utc, end_utc, is_booked) values
  ('00000000-0000-0000-0000-00000000d301', '00000000-0000-0000-0000-00000000d101',
    now() + interval '20 days', now() + interval '20 days 1 hour', false),
  ('00000000-0000-0000-0000-00000000d302', '00000000-0000-0000-0000-00000000d101',
    now() + interval '21 days', now() + interval '21 days 1 hour', true),
  ('00000000-0000-0000-0000-00000000d303', '00000000-0000-0000-0000-00000000d101',
    now() - interval '2 days', now() - interval '2 days' + interval '1 hour', false),
  ('00000000-0000-0000-0000-00000000d304', '00000000-0000-0000-0000-00000000d102',
    now() + interval '20 days', now() + interval '20 days 1 hour', false);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000d101","role":"authenticated"}';

create temp table save_result (n integer);
insert into save_result
select public.save_availability(
  'America/Chicago',
  '[{"day_of_week":2,"start":"10:00","end":"11:00"}]'::jsonb
);

select is(
  (select n from save_result),
  (select count(*)::integer from public.availability_slots
    where tutor_id = '00000000-0000-0000-0000-00000000d101'
      and is_booked = false
      and start_utc > now()
      and start_utc < now() + interval '14 days'),
  'save_availability returns the open slot count'
);
select cmp_ok(
  (select n from save_result),
  '>',
  0,
  'saving a weekly range materializes a future open slot'
);

reset role;

select is(
  (select count(*) from public.availability_slots
    where id = '00000000-0000-0000-0000-00000000d301'),
  0::bigint,
  'a future unbooked slot is deleted on save'
);
select is(
  (select is_booked from public.availability_slots
    where id = '00000000-0000-0000-0000-00000000d302'),
  true,
  'a future booked slot is kept'
);
select is(
  (select count(*) from public.availability_slots
    where id = '00000000-0000-0000-0000-00000000d303'),
  1::bigint,
  'a past unbooked slot is kept'
);
select is(
  (select count(*) from public.availability_slots
    where id = '00000000-0000-0000-0000-00000000d304'),
  1::bigint,
  'another tutor slot is untouched'
);
select is(
  (select count(*) from public.availability_templates
    where tutor_id = '00000000-0000-0000-0000-00000000d102'),
  1::bigint,
  'another tutor template is untouched'
);
select is(
  (select day_of_week::integer from public.availability_templates
    where tutor_id = '00000000-0000-0000-0000-00000000d101'),
  2,
  'the saved template replaces the old one'
);
select is(
  (select timezone from public.availability_templates
    where tutor_id = '00000000-0000-0000-0000-00000000d101'),
  'America/Chicago',
  'the template stores the given time zone'
);

-- 43. Another user cannot read this tutor's templates or slots.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000d103","role":"authenticated"}';
select is_empty(
  $$select id from public.availability_templates
    where tutor_id = '00000000-0000-0000-0000-00000000d101'
    union all
    select id from public.availability_slots
    where tutor_id = '00000000-0000-0000-0000-00000000d101'$$,
  'another user cannot read this tutor templates or slots'
);
reset role;

-- 44-48. Grants the Security Advisor cares about.
select ok(
  has_function_privilege('authenticated', 'public.save_availability(text, jsonb)', 'EXECUTE'),
  'authenticated can execute save_availability'
);
select ok(
  not has_function_privilege('anon', 'public.save_availability(text, jsonb)', 'EXECUTE'),
  'anon has no execute on save_availability'
);
select ok(
  has_function_privilege('service_role', 'public.materialize_availability_slots()', 'EXECUTE'),
  'service_role can execute materialize_availability_slots'
);
select ok(
  not has_function_privilege('authenticated', 'public.materialize_availability_slots()', 'EXECUTE'),
  'authenticated has no execute on materialize_availability_slots'
);
select ok(
  has_function_privilege('service_role', 'private.materialize_slots(uuid, timestamptz)', 'EXECUTE'),
  'service_role can execute private.materialize_slots'
);

-- 49-54. The save also records the tutor's zone, and a refused save leaves it alone.
select is(
  (select timezone from public.profiles
    where id = '00000000-0000-0000-0000-00000000d101'),
  'America/Chicago',
  'a save records the tutor time zone on the profile'
);
select is(
  (select timezone from public.profiles
    where id = '00000000-0000-0000-0000-00000000d102'),
  null,
  'a save leaves another tutor profile zone alone'
);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000d101","role":"authenticated"}';
select throws_ok(
  $$select public.save_availability('Not/AZone', '[]'::jsonb)$$,
  'P0001', 'invalid_timezone',
  'a save with a bad zone is refused'
);
select throws_ok(
  $$select public.save_availability('Europe/London', '[{"day_of_week":9}]'::jsonb)$$,
  'P0001', 'invalid_ranges',
  'a save with a good zone and bad ranges is refused'
);
reset role;
select is(
  (select timezone from public.profiles
    where id = '00000000-0000-0000-0000-00000000d101'),
  'America/Chicago',
  'a refused save leaves the profile zone unchanged'
);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000d101","role":"authenticated"}';
create temp table cleared_result (n integer);
insert into cleared_result select public.save_availability('  Europe/London  ', '[]'::jsonb);
reset role;
select is(
  (select timezone from public.profiles
    where id = '00000000-0000-0000-0000-00000000d101'),
  'Europe/London',
  'clearing the hours still records the trimmed zone'
);

select * from finish();
rollback;
