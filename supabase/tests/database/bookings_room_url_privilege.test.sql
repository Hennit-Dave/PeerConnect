-- PRD §9. Proves N-15 and N-11: no client reads bookings.daily_room_url directly. The URL leaves
-- the database only through get_call_access in state 'ready'. The other columns stay readable.
begin;
select plan(10);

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

select * from finish();
rollback;
