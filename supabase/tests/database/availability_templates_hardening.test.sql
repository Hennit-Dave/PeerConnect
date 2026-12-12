-- PRD §7. Proves SEC-02, SEC-12, N-05, DB-12, DB-17 for direct writes to availability_templates.
begin;
select plan(34);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000e101', 'fixture-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e102', 'fixture-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e103', 'fixture-legacy-bad-zone@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e104', 'fixture-legacy-good-zone@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e105', 'fixture-suspended@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true;
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000e105';

-- 1-3. Grants: anon cannot write, and the trigger function is not callable by clients.
set local role anon;
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 1, '09:00', '10:00', 'UTC')$$,
  '42501', null,
  'anon cannot insert a template'
);
reset role;
select ok(
  not has_function_privilege('authenticated', 'private.enforce_availability_template_rules()', 'EXECUTE'),
  'authenticated has no execute on the template trigger function'
);
select ok(
  not has_function_privilege('anon', 'private.enforce_availability_template_rules()', 'EXECUTE'),
  'anon has no execute on the template trigger function'
);

-- 4. Suspended.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e105","role":"authenticated"}';
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e105', 1, '09:00', '10:00', 'UTC')$$,
  '42501', null,
  'suspended tutor cannot insert a template directly'
);

set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e101","role":"authenticated"}';

-- 5-6. Time zone on insert, and exactly 60 minutes as the last accepted length.
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 1, '09:00', '10:00', 'Mars/Olympus')$$,
  'P0001', 'invalid_timezone',
  'direct insert rejects an unknown time zone'
);
select lives_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 1, '09:00', '10:00', '  UTC  ')$$,
  'direct insert accepts a valid 60-minute range'
);
-- 7-8.
select is(
  (select timezone from public.availability_templates
    where tutor_id = '00000000-0000-0000-0000-00000000e101' and local_start_time = '09:00'),
  'UTC',
  'direct insert stores the trimmed time zone'
);
select throws_ok(
  $$update public.availability_templates set timezone = 'Mars/Olympus'
    where tutor_id = '00000000-0000-0000-0000-00000000e101'$$,
  'P0001', 'invalid_timezone',
  'direct update rejects an unknown time zone'
);

-- 9-14. Length and quarter-hour marks.
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 2, '09:00', '09:59', 'UTC')$$,
  '23514',
  'new row for relation "availability_templates" violates check constraint "availability_templates_min_length_check"',
  'direct insert rejects a 59-minute range'
);
select throws_ok(
  $$update public.availability_templates set local_end_time = '09:59'
    where tutor_id = '00000000-0000-0000-0000-00000000e101'$$,
  '23514',
  'new row for relation "availability_templates" violates check constraint "availability_templates_min_length_check"',
  'direct update rejects a 59-minute range'
);
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 2, '14:10', '16:00', 'UTC')$$,
  '23514',
  'new row for relation "availability_templates" violates check constraint "availability_templates_quarter_hour_check"',
  'direct insert rejects a start at 14:10'
);
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 2, '14:00', '16:00:30', 'UTC')$$,
  '23514',
  'new row for relation "availability_templates" violates check constraint "availability_templates_quarter_hour_check"',
  'direct insert rejects an end with seconds'
);
select throws_ok(
  $$update public.availability_templates set local_start_time = '08:50'
    where tutor_id = '00000000-0000-0000-0000-00000000e101'$$,
  '23514',
  'new row for relation "availability_templates" violates check constraint "availability_templates_quarter_hour_check"',
  'direct update rejects a start off the quarter hour'
);
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 2, '22:00', '24:00', 'UTC')$$,
  '23514',
  'new row for relation "availability_templates" violates check constraint "availability_templates_before_midnight_check"',
  'direct insert rejects an end at 24:00'
);

-- 15-20. Overlap and touch on one day.
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 1, '09:30', '11:00', 'UTC')$$,
  'P0001', 'invalid_ranges',
  'direct insert rejects an overlapping range'
);
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 1, '10:00', '11:00', 'UTC')$$,
  'P0001', 'invalid_ranges',
  'direct insert rejects a touching range'
);
select lives_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 1, '10:15', '11:15', 'UTC')$$,
  'a range 15 minutes after another is accepted'
);
select throws_ok(
  $$update public.availability_templates set local_start_time = '09:30', local_end_time = '10:30'
    where tutor_id = '00000000-0000-0000-0000-00000000e101' and local_start_time = '10:15'$$,
  'P0001', 'invalid_ranges',
  'direct update rejects an overlapping range'
);
select throws_ok(
  $$update public.availability_templates set local_start_time = '10:00'
    where tutor_id = '00000000-0000-0000-0000-00000000e101' and local_start_time = '10:15'$$,
  'P0001', 'invalid_ranges',
  'direct update rejects a touching range'
);
select lives_ok(
  $$update public.availability_templates set local_end_time = '11:30'
    where tutor_id = '00000000-0000-0000-0000-00000000e101' and local_start_time = '10:15'$$,
  'an update does not collide with the row being updated'
);

-- 21-23. Three ranges on a day are the last accepted count.
select lives_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 1, '13:00', '14:00', 'UTC')$$,
  'a third range on one day is accepted'
);
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 1, '16:00', '17:00', 'UTC')$$,
  'P0001', 'invalid_ranges',
  'direct insert rejects a fourth range on one day'
);
select lives_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 2, '16:00', '17:00', 'UTC')$$,
  'the same times on another day are accepted'
);
-- 24.
select throws_ok(
  $$update public.availability_templates set day_of_week = 1
    where tutor_id = '00000000-0000-0000-0000-00000000e101' and day_of_week = 2$$,
  'P0001', 'invalid_ranges',
  'direct update cannot move a fourth range onto a full day'
);

-- 25-26. One statement: each row sees the rows the statement already inserted.
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values
      ('00000000-0000-0000-0000-00000000e101', 3, '09:00', '11:00', 'UTC'),
      ('00000000-0000-0000-0000-00000000e101', 3, '10:00', '12:00', 'UTC')$$,
  'P0001', 'invalid_ranges',
  'a multi-row insert rejects rows that overlap each other'
);
select is(
  (select count(*) from public.availability_templates
    where tutor_id = '00000000-0000-0000-0000-00000000e101' and day_of_week = 3),
  0::bigint,
  'the refused multi-row insert stores nothing'
);

-- 27. save_availability agrees with the trigger on a full 21-range week.
select lives_ok(
  $$select public.save_availability('America/Chicago', (
    select jsonb_agg(jsonb_build_object('day_of_week', d, 'start', s, 'end', e))
    from generate_series(0, 6) as d
    cross join (values ('08:00', '09:00'), ('09:15', '10:15'), ('10:30', '11:30')) as v(s, e)
  ))$$,
  'save_availability still stores 21 ranges with 15-minute gaps'
);
-- 28. With seven days of three ranges, any 22nd row also breaks the per-day limit.
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 4, '20:00', '21:00', 'America/Chicago')$$,
  'P0001', 'invalid_ranges',
  'direct insert rejects a 22nd range'
);

-- 29-30. A forged tutor_id gets the same refusal whether or not it would collide,
-- so the trigger reveals nothing about another tutor's hours.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e102","role":"authenticated"}';
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 4, '08:00', '09:00', 'UTC')$$,
  '42501', 'not_allowed',
  'a forged tutor_id that would collide is refused as not allowed'
);
select throws_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-00000000e101', 4, '20:00', '21:00', 'UTC')$$,
  '42501', 'not_allowed',
  'a forged tutor_id that would not collide is refused the same way'
);
reset role;

-- 31-34. A bad row stored before the trigger existed does not stop materialization.
set local session_replication_role = replica;
insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
values ('00000000-0000-0000-0000-00000000e103', 1, '14:00', '16:00', 'Mars/Olympus');
set local session_replication_role = origin;
insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
values ('00000000-0000-0000-0000-00000000e104', 1, '14:00', '16:00', 'UTC');

select is(
  (select timezone from public.availability_templates
    where tutor_id = '00000000-0000-0000-0000-00000000e103'),
  'Mars/Olympus',
  'the fixture bad-zone row is stored with the trigger bypassed'
);
select lives_ok(
  $$select private.materialize_slots(null, '2027-03-01 00:00+00')$$,
  'materialization does not raise on a stored bad time zone'
);
select is(
  (select count(*) from public.availability_slots
    where tutor_id = '00000000-0000-0000-0000-00000000e104'),
  4::bigint,
  'the other tutor still gets slots'
);
select is(
  (select count(*) from public.availability_slots
    where tutor_id = '00000000-0000-0000-0000-00000000e103'),
  0::bigint,
  'the bad row creates no slots'
);

select * from finish();
rollback;
