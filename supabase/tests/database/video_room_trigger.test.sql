-- PRD §9. Proves DB-13, R-10, R-01 and SEC-07 for the trigger that asks create-video-room for
-- a room: it fires once, when book_slot first writes the times, never on a reschedule, never
-- when a room exists, and a failed request never rolls back the booking.
begin;
select plan(16);

-- Ids: c0xx users, c1xx requests, c2xx bookings, c3xx slots.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000c001', 'fixture-room-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000c002', 'fixture-room-tutor@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true
 where id in ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002');

insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-00000000c101', '00000000-0000-0000-0000-00000000c001', 'First booking', 'claimed'),
  ('00000000-0000-0000-0000-00000000c102', '00000000-0000-0000-0000-00000000c001', 'Vault missing', 'claimed'),
  ('00000000-0000-0000-0000-00000000c103', '00000000-0000-0000-0000-00000000c001', 'Reschedule', 'claimed'),
  ('00000000-0000-0000-0000-00000000c104', '00000000-0000-0000-0000-00000000c001', 'Has room', 'claimed'),
  ('00000000-0000-0000-0000-00000000c105', '00000000-0000-0000-0000-00000000c001', 'Cancelled', 'claimed');

insert into public.bookings
  (id, request_id, requester_id, tutor_id, status, scheduled_start_utc, scheduled_end_utc, daily_room_url)
values
  ('00000000-0000-0000-0000-00000000c201', '00000000-0000-0000-0000-00000000c101',
   '00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002', 'confirmed',
   null, null, null),
  ('00000000-0000-0000-0000-00000000c202', '00000000-0000-0000-0000-00000000c102',
   '00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002', 'confirmed',
   null, null, null),
  -- Times set, room still missing: a reschedule here must not ask again (get_call_access does).
  ('00000000-0000-0000-0000-00000000c203', '00000000-0000-0000-0000-00000000c103',
   '00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002', 'confirmed',
   now() + interval '2 days', now() + interval '2 days 1 hour', null),
  ('00000000-0000-0000-0000-00000000c204', '00000000-0000-0000-0000-00000000c104',
   '00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002', 'confirmed',
   null, null, 'https://example.test/room'),
  ('00000000-0000-0000-0000-00000000c205', '00000000-0000-0000-0000-00000000c105',
   '00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002', 'cancelled',
   null, null, null);

insert into public.availability_slots (id, tutor_id, start_utc, end_utc, is_booked) values
  ('00000000-0000-0000-0000-00000000c301', '00000000-0000-0000-0000-00000000c002', now() + interval '1 day', now() + interval '1 day 1 hour', false),
  ('00000000-0000-0000-0000-00000000c302', '00000000-0000-0000-0000-00000000c002', now() + interval '1 day 2 hours', now() + interval '1 day 3 hours', false),
  ('00000000-0000-0000-0000-00000000c303', '00000000-0000-0000-0000-00000000c002', now() + interval '2 days', now() + interval '2 days 1 hour', true),
  ('00000000-0000-0000-0000-00000000c304', '00000000-0000-0000-0000-00000000c002', now() + interval '3 days', now() + interval '3 days 1 hour', false);

-- Vault rows are inside this transaction, so the rollback restores the developer's own.
create function pg_temp.set_vault(p_url text, p_secret text)
returns void
language plpgsql
as $$
begin
  delete from vault.secrets where name in ('project_url', 'cron_secret');
  if p_url is not null then
    perform vault.create_secret(p_url, 'project_url');
  end if;
  if p_secret is not null then
    perform vault.create_secret(p_secret, 'cron_secret');
  end if;
end;
$$;

-- Shape of the trigger and its function.
select has_trigger('public', 'bookings', 'bookings_request_video_room',
  'db13_trigger: bookings has the room-request trigger');
select ok(
  (select p.prosecdef and p.proconfig = array['search_path=""']
     from pg_proc p where p.oid = 'private.request_video_room()'::regprocedure),
  'sec09_definer: the trigger function is security definer with an empty search_path'
);
select ok(
  not has_function_privilege('anon', 'private.request_video_room()', 'execute')
  and not has_function_privilege('authenticated', 'private.request_video_room()', 'execute'),
  'sec09_revoked: anon and authenticated cannot execute the trigger function'
);

do $$
begin
  perform pg_temp.set_vault('http://edge.invalid/', 'canary-secret-for-test');
end;
$$;
create temporary table queue_before as select count(*) as total from net.http_request_queue;

-- First time-setting through book_slot: exactly one request, with only the booking id.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}';
select lives_ok(
  $$select public.book_slot('00000000-0000-0000-0000-00000000c201', '00000000-0000-0000-0000-00000000c301')$$,
  'db13_book: the requester books a slot'
);
reset role;

select is(
  (select count(*) from net.http_request_queue), (select total + 1 from queue_before),
  'db13_fires_once: booking the first time queues exactly one call'
);
select ok(
  (select q.url = 'http://edge.invalid/functions/v1/create-video-room'
      and convert_from(q.body, 'UTF8')::jsonb
          = jsonb_build_object('booking_id', '00000000-0000-0000-0000-00000000c201')
      and q.headers ->> 'x-cron-secret' = 'canary-secret-for-test'
     from net.http_request_queue q
    order by q.id desc limit 1),
  'db13_body: the call goes to create-video-room with only the booking id and the cron header'
);

-- Reschedule: times change, the room is still missing, nothing is queued.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}';
select lives_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-00000000c203', '00000000-0000-0000-0000-00000000c304')$$,
  'db13_reschedule: the requester reschedules'
);
reset role;
select is(
  (select count(*) from net.http_request_queue), (select total + 1 from queue_before),
  'db13_no_reschedule: a reschedule queues no call'
);

-- A booking that already has a room, and a cancelled one: no call.
update public.bookings
   set scheduled_start_utc = now() + interval '4 days', scheduled_end_utc = now() + interval '4 days 1 hour'
 where id = '00000000-0000-0000-0000-00000000c204';
select is(
  (select count(*) from net.http_request_queue), (select total + 1 from queue_before),
  'db13_has_room: times on a booking with a room queue no call'
);
update public.bookings
   set scheduled_start_utc = now() + interval '5 days', scheduled_end_utc = now() + interval '5 days 1 hour'
 where id = '00000000-0000-0000-0000-00000000c205';
select is(
  (select count(*) from net.http_request_queue), (select total + 1 from queue_before),
  'db13_not_confirmed: times on a cancelled booking queue no call'
);

-- Vault empty: the HTTP call fails, the booking still goes through.
do $$
begin
  perform pg_temp.set_vault(null, null);
end;
$$;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}';
select lives_ok(
  $$select public.book_slot('00000000-0000-0000-0000-00000000c202', '00000000-0000-0000-0000-00000000c302')$$,
  'db13_failure_kept: book_slot succeeds while the room request fails'
);
reset role;
select ok(
  (select b.scheduled_start_utc is not null and b.scheduled_end_utc is not null
     from public.bookings b where b.id = '00000000-0000-0000-0000-00000000c202'),
  'db13_failure_times: the booking kept both times'
);
select ok(
  (select s.is_booked from public.availability_slots s where s.id = '00000000-0000-0000-0000-00000000c302'),
  'db13_failure_slot: the slot stays booked'
);
select is(
  (select count(*) from public.notifications
    where type = 'booking_scheduled'
      and payload ->> 'booking_id' = '00000000-0000-0000-0000-00000000c202'),
  1::bigint,
  'db13_failure_notification: the tutor notification was still written'
);
select is(
  (select count(*) from net.http_request_queue), (select total + 1 from queue_before),
  'db13_failure_queue: the failed request queued nothing'
);
select is(
  (select daily_room_url from public.bookings where id = '00000000-0000-0000-0000-00000000c202'),
  null,
  'db13_failure_no_url: no room URL was invented'
);

select * from finish();
rollback;
