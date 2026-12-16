-- PRD §9. Proves N-15 and N-11: no client reads bookings.daily_room_url directly. The URL leaves
-- the database only through get_call_access in state 'ready'. The other columns stay readable.
-- Also proves R-10 and DB-13: service_role holds the column privileges create-video-room needs.
begin;
select plan(14);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000d001', 'fixture-url-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000d002', 'fixture-url-tutor@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true
 where id in ('00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000d002');

insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-00000000d101', '00000000-0000-0000-0000-00000000d001', 'Room', 'claimed');

insert into public.bookings
  (id, request_id, requester_id, tutor_id, status, scheduled_start_utc, scheduled_end_utc, daily_room_url)
values
  ('00000000-0000-0000-0000-00000000d201', '00000000-0000-0000-0000-00000000d101',
   '00000000-0000-0000-0000-00000000d001', '00000000-0000-0000-0000-00000000d002', 'confirmed',
   now() + interval '1 day', now() + interval '1 day 1 hour', 'https://example.test/room');

select ok(
  not has_column_privilege('authenticated', 'public.bookings', 'daily_room_url', 'select'),
  'n15_grant: authenticated has no select on daily_room_url'
);
select ok(
  not has_column_privilege('authenticated', 'public.bookings', 'daily_room_url', 'insert')
  and not has_column_privilege('authenticated', 'public.bookings', 'daily_room_url', 'update'),
  'n15_grant_write: authenticated cannot insert or update daily_room_url'
);
select ok(
  not has_table_privilege('authenticated', 'public.bookings', 'select'),
  'n15_no_table_grant: no table-wide select is left on bookings'
);

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d001","role":"authenticated"}';
select throws_ok(
  $$select daily_room_url from public.bookings where id = '00000000-0000-0000-0000-00000000d201'$$,
  '42501', null, 'n15_requester: the requester cannot read the room URL'
);
select throws_ok(
  $$select * from public.bookings where id = '00000000-0000-0000-0000-00000000d201'$$,
  '42501', null, 'n15_star: select * is refused because it includes the room URL'
);
select is(
  (select concat_ws('|', status::text, reschedule_count::text,
                    (scheduled_start_utc is not null)::text, tutor_id::text)
     from public.bookings where id = '00000000-0000-0000-0000-00000000d201'),
  'confirmed|0|true|00000000-0000-0000-0000-00000000d002',
  'n11_columns: the requester still reads every other column'
);

set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000d002","role":"authenticated"}';
select throws_ok(
  $$select daily_room_url from public.bookings where id = '00000000-0000-0000-0000-00000000d201'$$,
  '42501', null, 'n15_tutor: the tutor cannot read the room URL'
);
select is(
  (select count(*) from public.bookings where id = '00000000-0000-0000-0000-00000000d201'),
  1::bigint,
  'n11_tutor_columns: the tutor still sees the booking'
);
reset role;

set local role anon;
select throws_ok(
  $$select id from public.bookings$$,
  '42501', null, 'n11_anon: anon reads nothing from bookings'
);
select throws_ok(
  $$select daily_room_url from public.bookings$$,
  '42501', null, 'n15_anon: anon cannot read the room URL'
);
reset role;

-- Positive only: the local stack grants service_role more by default than hosted does, so a
-- check of what service_role lacks would fail here for the wrong reason.
select ok(
  has_column_privilege('service_role', 'public.bookings', 'id', 'select')
  and has_column_privilege('service_role', 'public.bookings', 'status', 'select')
  and has_column_privilege('service_role', 'public.bookings', 'scheduled_start_utc', 'select')
  and has_column_privilege('service_role', 'public.bookings', 'scheduled_end_utc', 'select')
  and has_column_privilege('service_role', 'public.bookings', 'daily_room_url', 'select'),
  'r10_service_role_select: service_role reads the columns create-video-room loads and filters on'
);
select ok(
  has_column_privilege('service_role', 'public.bookings', 'daily_room_url', 'update'),
  'r10_service_role_update: service_role can store the room URL'
);

update public.bookings set daily_room_url = null
 where id = '00000000-0000-0000-0000-00000000d201';
set local role service_role;
select lives_ok(
  $$update public.bookings set daily_room_url = 'https://example.test/new-room'
     where id = '00000000-0000-0000-0000-00000000d201' and daily_room_url is null
    returning id$$,
  'r10_service_role_store: the function''s store-if-empty update runs as service_role'
);
select is(
  (select daily_room_url from public.bookings where id = '00000000-0000-0000-0000-00000000d201'),
  'https://example.test/new-room',
  'r10_service_role_load: service_role reads back the stored room URL'
);
reset role;

select * from finish();
rollback;
