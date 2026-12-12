-- PRD §7, §15. Proves N-01, N-04, N-05, N-09, N-11, N-19, DB-10, DB-12, DB-17, SEC-02, SEC-03
-- for profiles.timezone, get_booking_zones, the booking_scheduled notice and the zone backfill.
begin;
select plan(47);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000e001', 'fixture-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e002', 'fixture-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e003', 'fixture-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e004', 'fixture-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e005', 'fixture-unconfirmed@pgtap.invalid');

update public.profiles
   set age_eligibility_confirmed = true
 where id <> '00000000-0000-0000-0000-00000000e005';

insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-00000000e011', '00000000-0000-0000-0000-00000000e001', 'Req A', 'claimed'),
  ('00000000-0000-0000-0000-00000000e012', '00000000-0000-0000-0000-00000000e004', 'Req B', 'claimed'),
  ('00000000-0000-0000-0000-00000000e013', '00000000-0000-0000-0000-00000000e005', 'Req C', 'claimed');

insert into public.bookings (id, request_id, requester_id, tutor_id) values
  ('00000000-0000-0000-0000-00000000e021', '00000000-0000-0000-0000-00000000e011',
    '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002'),
  ('00000000-0000-0000-0000-00000000e022', '00000000-0000-0000-0000-00000000e012',
    '00000000-0000-0000-0000-00000000e004', '00000000-0000-0000-0000-00000000e002'),
  ('00000000-0000-0000-0000-00000000e023', '00000000-0000-0000-0000-00000000e013',
    '00000000-0000-0000-0000-00000000e005', '00000000-0000-0000-0000-00000000e002');

update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000e004';

insert into public.availability_slots (id, tutor_id, start_utc, end_utc, is_booked) values
  ('00000000-0000-0000-0000-00000000e031', '00000000-0000-0000-0000-00000000e002',
    now() + interval '2 days', now() + interval '2 days 1 hour', false),
  ('00000000-0000-0000-0000-00000000e032', '00000000-0000-0000-0000-00000000e002',
    now() + interval '3 days', now() + interval '3 days 1 hour', true);

-- 1-2. DB-10, N-04: the grants are exactly these columns.
select is(
  (select array_agg(column_name::text order by column_name)
     from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'profiles'
      and grantee = 'authenticated' and privilege_type = 'SELECT'),
  array['avg_rating', 'bio', 'full_name', 'id', 'rating_count', 'school_name']::text[],
  'db10: timezone is not in the public select grant'
);
select is(
  (select array_agg(column_name::text order by column_name)
     from information_schema.column_privileges
    where table_schema = 'public' and table_name = 'profiles'
      and grantee = 'authenticated' and privilege_type = 'UPDATE'),
  array['age_eligibility_confirmed', 'bio', 'full_name', 'school_name', 'timezone']::text[],
  'n04: timezone is the only new client-writable profile column'
);

-- 3-4. The tutor saves a zone.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e002","role":"authenticated"}';
select lives_ok(
  $$update public.profiles set timezone = ' Europe/London '
     where id = '00000000-0000-0000-0000-00000000e002'$$,
  'timezone: a user saves a valid zone on their own row'
);
reset role;
select is(
  (select timezone from public.profiles where id = '00000000-0000-0000-0000-00000000e002'),
  'Europe/London',
  'timezone: the stored value is trimmed'
);

-- 5-7. Bad values.
set local role authenticated;
select throws_ok(
  $$update public.profiles set timezone = 'Mars/Olympus'
     where id = '00000000-0000-0000-0000-00000000e002'$$,
  'P0001', 'invalid_timezone',
  'timezone: an unknown name is rejected'
);
select throws_ok(
  $$update public.profiles set timezone = ''
     where id = '00000000-0000-0000-0000-00000000e002'$$,
  'P0001', 'invalid_timezone',
  'timezone: an empty string is rejected'
);
select throws_ok(
  $$update public.profiles set timezone = repeat('A', 200)
     where id = '00000000-0000-0000-0000-00000000e002'$$,
  'P0001', 'invalid_timezone',
  'timezone: a 200 character string is rejected'
);

-- 8-13. Another signed-in user: cannot read it and cannot write it.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select is(
  (select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000e002'),
  1::bigint,
  'db10: the other user row itself is visible'
);
select throws_ok(
  $$select timezone from public.profiles where id = '00000000-0000-0000-0000-00000000e002'$$,
  '42501', null,
  'db10: a signed-in user cannot read another user time zone'
);
select throws_ok(
  $$select id from public.profiles where timezone = 'Europe/London'$$,
  '42501', null,
  'db10: a signed-in user cannot filter profiles by time zone'
);
select is_empty(
  $$update public.profiles set timezone = 'Asia/Tokyo'
     where id = '00000000-0000-0000-0000-00000000e002' returning id$$,
  'sec02: a user cannot set another user time zone'
);
reset role;
select is(
  (select timezone from public.profiles where id = '00000000-0000-0000-0000-00000000e002'),
  'Europe/London',
  'sec02: the other user zone is unchanged'
);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e004","role":"authenticated"}';
select is_empty(
  $$update public.profiles set timezone = 'Asia/Tokyo'
     where id = '00000000-0000-0000-0000-00000000e004' returning id$$,
  'n05: a suspended user cannot set a time zone'
);
reset role;

-- 14-15. anon.
set local role anon;
select throws_ok(
  $$select timezone from public.profiles$$,
  '42501', null,
  'anon cannot read the timezone column'
);
select throws_ok(
  $$update public.profiles set timezone = 'UTC'$$,
  '42501', null,
  'anon cannot write the timezone column'
);
reset role;

-- 16-17. get_booking_zones: both participants get the same two rows. The requester has no zone.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select results_eq(
  $$select user_id, timezone
      from public.get_booking_zones('00000000-0000-0000-0000-00000000e021')
     order by user_id$$,
  $$values ('00000000-0000-0000-0000-00000000e001'::uuid, null::text),
           ('00000000-0000-0000-0000-00000000e002'::uuid, 'Europe/London'::text)$$,
  'zones: the requester gets both participants, with NULL for no zone'
);
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e002","role":"authenticated"}';
select results_eq(
  $$select user_id, timezone
      from public.get_booking_zones('00000000-0000-0000-0000-00000000e021')
     order by user_id$$,
  $$values ('00000000-0000-0000-0000-00000000e001'::uuid, null::text),
           ('00000000-0000-0000-0000-00000000e002'::uuid, 'Europe/London'::text)$$,
  'zones: the tutor gets both participants'
);

-- 18-22. Everyone else.
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e003","role":"authenticated"}';
select throws_ok(
  $$select * from public.get_booking_zones('00000000-0000-0000-0000-00000000e021')$$,
  'P0001', 'not_allowed',
  'zones: a stranger is refused'
);
select throws_ok(
  $$select * from public.get_booking_zones('00000000-0000-0000-0000-00000000eeee')$$,
  'P0001', 'not_allowed',
  'zones: a missing booking is refused with the same code'
);
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e004","role":"authenticated"}';
select throws_ok(
  $$select * from public.get_booking_zones('00000000-0000-0000-0000-00000000e022')$$,
  'P0001', 'not_allowed',
  'zones: a suspended participant gets nothing'
);
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e005","role":"authenticated"}';
select throws_ok(
  $$select * from public.get_booking_zones('00000000-0000-0000-0000-00000000e023')$$,
  'P0001', 'not_allowed',
  'zones: an unconfirmed participant gets nothing'
);
reset role;
set local role anon;
select throws_ok(
  $$select * from public.get_booking_zones('00000000-0000-0000-0000-00000000e021')$$,
  '42501', null,
  'zones: anon cannot execute get_booking_zones'
);
reset role;

-- 23-25. A refused booking writes no notice.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-00000000e021', '00000000-0000-0000-0000-00000000e032')$$,
  'P0001', 'slot_unavailable',
  'n09: a taken slot is refused'
);
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e002","role":"authenticated"}';
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-00000000e021', '00000000-0000-0000-0000-00000000e031')$$,
  'P0001', 'not_allowed',
  'sec02: the tutor cannot book for the requester'
);
reset role;
-- Counts look at this file's users only, so rows already in a local database do not count.
select is(
  (select count(*) from public.notifications where type = 'booking_scheduled' and user_id::text like '%00000000e00_'),
  0::bigint,
  'a refused booking writes no booking_scheduled row'
);

-- 26-29. A successful booking writes one row, for the tutor only, holding the booking id only.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select lives_ok(
  $$select public.book_slot('00000000-0000-0000-0000-00000000e021', '00000000-0000-0000-0000-00000000e031')$$,
  'the requester books a free slot'
);
reset role;
select is(
  (select count(*) from public.notifications where type = 'booking_scheduled' and user_id::text like '%00000000e00_'),
  1::bigint,
  'exactly one booking_scheduled row exists'
);
select is(
  (select user_id from public.notifications where type = 'booking_scheduled' and user_id::text like '%00000000e00_'),
  '00000000-0000-0000-0000-00000000e002'::uuid,
  'the booking_scheduled row is for the tutor'
);
select is(
  (select payload from public.notifications where type = 'booking_scheduled' and user_id::text like '%00000000e00_'),
  '{"booking_id":"00000000-0000-0000-0000-00000000e021"}'::jsonb,
  'db17: the payload holds the booking id and nothing else'
);

-- 30-34. Who can read it, and a second call adds nothing.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e002","role":"authenticated"}';
select is(
  (select count(*) from public.notifications where type = 'booking_scheduled' and user_id::text like '%00000000e00_'),
  1::bigint,
  'the tutor reads the row'
);
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select is_empty(
  $$select id from public.notifications where type = 'booking_scheduled' and user_id::text like '%00000000e00_'$$,
  'the requester cannot read the tutor row'
);
select throws_ok(
  $$select public.book_slot('00000000-0000-0000-0000-00000000e021', '00000000-0000-0000-0000-00000000e031')$$,
  'P0001', 'wrong_state',
  'a second booking of the same booking is refused'
);
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e003","role":"authenticated"}';
select is_empty(
  $$select id from public.notifications where type = 'booking_scheduled' and user_id::text like '%00000000e00_'$$,
  'a stranger cannot read the row'
);
reset role;
select is(
  (select count(*) from public.notifications where type = 'booking_scheduled' and user_id::text like '%00000000e00_'),
  1::bigint,
  'there is still one row'
);

-- 35-37. The type check: the six earlier values, the new one, and nothing else.
select lives_ok(
  $$insert into public.notifications (user_id, type)
    select '00000000-0000-0000-0000-00000000e003', t
      from unnest(array['matching_request', 'request_claimed', 'booking_rescheduled',
                        'booking_cancelled', 'new_message', 'rating_received']) as t$$,
  'type check: the six earlier values are still accepted'
);
select lives_ok(
  $$insert into public.notifications (user_id, type)
    values ('00000000-0000-0000-0000-00000000e003', 'booking_scheduled')$$,
  'type check: booking_scheduled is accepted'
);
select throws_ok(
  $$insert into public.notifications (user_id, type)
    values ('00000000-0000-0000-0000-00000000e003', 'booking_exploded')$$,
  '23514', null,
  'type check: an unknown type is rejected'
);

-- 38-39. The helpers are not callable by clients.
set local role authenticated;
select throws_ok(
  $$select private.backfill_profile_timezones()$$,
  '42501', null,
  'authenticated cannot execute the backfill'
);
select throws_ok(
  $$select private.require_timezone('UTC')$$,
  '42501', null,
  'authenticated cannot execute the zone helper'
);
reset role;

-- 40-47. The backfill. e001 has hours and no zone, e002 already has a zone, e003 has a stored
-- row with an unknown zone from before the hardening trigger, e005 has no hours.
insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
values
  ('00000000-0000-0000-0000-00000000e001', 1, '09:00', '10:00', 'Europe/London'),
  ('00000000-0000-0000-0000-00000000e001', 2, '09:00', '10:00', 'America/Chicago'),
  ('00000000-0000-0000-0000-00000000e002', 1, '09:00', '10:00', 'Asia/Tokyo');

alter table public.availability_templates disable trigger availability_templates_rules_before_write;
insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
values ('00000000-0000-0000-0000-00000000e003', 1, '09:00', '10:00', 'Mars/Olympus');
alter table public.availability_templates enable trigger availability_templates_rules_before_write;

select is(
  (select timezone from public.profiles where id = '00000000-0000-0000-0000-00000000e001'),
  null,
  'backfill: the tutor with hours starts with no zone'
);
select lives_ok(
  $$select private.backfill_profile_timezones()$$,
  'backfill: a stored unknown zone does not abort it'
);
select is(
  (select timezone from public.profiles where id = '00000000-0000-0000-0000-00000000e001'),
  'America/Chicago',
  'backfill: a NULL zone is set from the alphabetically first template zone'
);
select is(
  (select timezone from public.profiles where id = '00000000-0000-0000-0000-00000000e002'),
  'Europe/London',
  'backfill: a zone already set is left alone'
);
select is(
  (select timezone from public.profiles where id = '00000000-0000-0000-0000-00000000e003'),
  null,
  'backfill: an unknown zone is not copied'
);
select is(
  (select timezone from public.profiles where id = '00000000-0000-0000-0000-00000000e005'),
  null,
  'backfill: a profile with no hours stays NULL'
);
select lives_ok(
  $$select private.backfill_profile_timezones()$$,
  'backfill: running it twice is harmless'
);
select is(
  (select timezone from public.profiles where id = '00000000-0000-0000-0000-00000000e001'),
  'America/Chicago',
  'backfill: the second run changes nothing'
);

select * from finish();
rollback;
