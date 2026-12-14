-- PRD §9. Proves N-15, N-11, N-05, N-01 and DB-13 for get_call_access: participants only, the
-- server clock decides, the call opens exactly 10 minutes before the start, and the room URL
-- leaves the database only in state 'ready'. now() is fixed for the whole transaction, so the
-- boundaries below are exact.
begin;
select plan(23);

-- Ids: e0xx users, e1xx requests, e2xx bookings, e3xx slots.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000e001', 'fixture-call-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e002', 'fixture-call-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e003', 'fixture-call-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000e004', 'fixture-call-suspended-requester@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true
 where id in ('00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002',
              '00000000-0000-0000-0000-00000000e003', '00000000-0000-0000-0000-00000000e004');
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000e004';

insert into public.requests (id, requester_id, description, status)
select ('00000000-0000-0000-0000-00000000e1' || lpad(n::text, 2, '0'))::uuid,
       case when n = 9 then '00000000-0000-0000-0000-00000000e004'::uuid
            else '00000000-0000-0000-0000-00000000e001'::uuid end,
       'Call ' || n, 'claimed'
  from generate_series(1, 10) as n;

insert into public.bookings
  (id, request_id, requester_id, tutor_id, status, scheduled_start_utc, scheduled_end_utc, daily_room_url)
values
  -- 01 waiting for a time
  ('00000000-0000-0000-0000-00000000e201', '00000000-0000-0000-0000-00000000e101',
   '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002', 'confirmed',
   null, null, null),
  -- 02 one second before the call opens
  ('00000000-0000-0000-0000-00000000e202', '00000000-0000-0000-0000-00000000e102',
   '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002', 'confirmed',
   now() + interval '10 minutes 1 second', now() + interval '1 hour 10 minutes 1 second', 'https://example.test/room'),
  -- 03 the exact moment the call opens
  ('00000000-0000-0000-0000-00000000e203', '00000000-0000-0000-0000-00000000e103',
   '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002', 'confirmed',
   now() + interval '10 minutes', now() + interval '1 hour 10 minutes', 'https://example.test/room'),
  -- 04 open, room still missing
  ('00000000-0000-0000-0000-00000000e204', '00000000-0000-0000-0000-00000000e104',
   '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002', 'confirmed',
   now() + interval '5 minutes', now() + interval '1 hour 5 minutes', null),
  -- 05 cancelled, inside the window, with a room
  ('00000000-0000-0000-0000-00000000e205', '00000000-0000-0000-0000-00000000e105',
   '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002', 'cancelled',
   now() + interval '5 minutes', now() + interval '1 hour 5 minutes', 'https://example.test/room'),
  -- 06 completed
  ('00000000-0000-0000-0000-00000000e206', '00000000-0000-0000-0000-00000000e106',
   '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002', 'completed',
   now() - interval '30 minutes', now() + interval '30 minutes', 'https://example.test/room'),
  -- 07 still confirmed, but the end has passed
  ('00000000-0000-0000-0000-00000000e207', '00000000-0000-0000-0000-00000000e107',
   '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002', 'confirmed',
   now() - interval '2 hours', now() - interval '1 hour', 'https://example.test/room'),
  -- 08 will be rescheduled later
  ('00000000-0000-0000-0000-00000000e208', '00000000-0000-0000-0000-00000000e108',
   '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002', 'confirmed',
   now() + interval '2 hours', now() + interval '3 hours', 'https://example.test/room'),
  -- 09 the requester is suspended
  ('00000000-0000-0000-0000-00000000e209', '00000000-0000-0000-0000-00000000e109',
   '00000000-0000-0000-0000-00000000e004', '00000000-0000-0000-0000-00000000e002', 'confirmed',
   now() + interval '5 minutes', now() + interval '1 hour 5 minutes', 'https://example.test/room'),
  -- 10 in progress
  ('00000000-0000-0000-0000-00000000e210', '00000000-0000-0000-0000-00000000e110',
   '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e002', 'confirmed',
   now() - interval '5 minutes', now() + interval '55 minutes', 'https://example.test/room');

insert into public.availability_slots (id, tutor_id, start_utc, end_utc, is_booked) values
  ('00000000-0000-0000-0000-00000000e308', '00000000-0000-0000-0000-00000000e002', now() + interval '2 hours', now() + interval '3 hours', true),
  ('00000000-0000-0000-0000-00000000e309', '00000000-0000-0000-0000-00000000e002', now() + interval '3 days', now() + interval '3 days 1 hour', false);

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

-- One line per call: state | opens_at as an offset from now() | room_url.
create function pg_temp.access_of(p_booking uuid)
returns text
language sql
as $$
  select concat_ws('|', a.state,
                   coalesce((a.opens_at - now())::text, 'no opens_at'),
                   coalesce(a.room_url, 'no url'))
    from public.get_call_access(p_booking) a;
$$;
grant execute on function pg_temp.access_of(uuid) to authenticated;

do $$
begin
  perform pg_temp.set_vault('http://edge.invalid/', 'canary-secret-for-test');
end;
$$;
create temporary table queue_before as select count(*) as total from net.http_request_queue;

-- Refusals.
set local role anon;
select throws_ok(
  $$select * from public.get_call_access('00000000-0000-0000-0000-00000000e203')$$,
  '42501', null, 'n15_anon: anon cannot execute get_call_access'
);
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e003","role":"authenticated"}';
select throws_ok(
  $$select * from public.get_call_access('00000000-0000-0000-0000-00000000e203')$$,
  'P0001', 'not_allowed', 'n11_stranger: someone outside the booking is refused'
);
select throws_ok(
  $$select * from public.get_call_access('00000000-0000-0000-0000-00000000efff')$$,
  'P0001', 'not_allowed', 'n11_missing: a missing booking gets the same refusal'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e004","role":"authenticated"}';
select throws_ok(
  $$select * from public.get_call_access('00000000-0000-0000-0000-00000000e209')$$,
  'P0001', 'not_allowed', 'n05_suspended: a suspended participant is refused'
);

-- States, as the requester.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e201'),
  'waiting_for_time|no opens_at|no url',
  'r01_waiting: no time yet means waiting_for_time and no URL');
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e202'),
  'too_early|00:00:01|no url',
  'n15_too_early: 10m01s before the start is too early and hides the URL');
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e203'),
  'ready|00:00:00|https://example.test/room',
  'n15_opens: exactly 10m00s before the start the call is ready');
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e210'),
  'ready|-00:15:00|https://example.test/room',
  'n15_in_progress: a call in progress is ready');
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e205'),
  'ended|-00:05:00|no url',
  'n15_cancelled: a cancelled booking is ended and hides the URL');
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e206'),
  'ended|-00:40:00|no url',
  'n15_completed: a completed booking is ended and hides the URL');
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e207'),
  'ended|-02:10:00|no url',
  'n15_past_end: a confirmed booking past its end is ended and hides the URL');

reset role;
select is(
  (select count(*) from net.http_request_queue), (select total from queue_before),
  'db13_no_other_retry: no state but preparing queued a request'
);
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';

-- Preparing asks create-video-room again, once per call.
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e204'),
  'preparing|-00:05:00|no url',
  'db13_preparing: open with no room yet is preparing');
reset role;
select is(
  (select count(*) from net.http_request_queue), (select total + 1 from queue_before),
  'db13_retry: preparing queued exactly one room request'
);
select ok(
  (select convert_from(q.body, 'UTF8')::jsonb
          = jsonb_build_object('booking_id', '00000000-0000-0000-0000-00000000e204')
     from net.http_request_queue q order by q.id desc limit 1),
  'db13_retry_body: the retry sends only the booking id'
);
-- With the request failing, preparing still answers.
do $$
begin
  perform pg_temp.set_vault(null, null);
end;
$$;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e204'),
  'preparing|-00:05:00|no url',
  'db13_retry_failure: a failed retry still returns preparing');

-- The tutor side gets the same answer.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e002","role":"authenticated"}';
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e203'),
  'ready|00:00:00|https://example.test/room',
  'n11_tutor: the tutor is a participant too');

-- A later reschedule moves the gate with it.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000e001","role":"authenticated"}';
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e208'),
  'too_early|01:50:00|no url',
  'n15_before_reschedule: two hours out is too early');
select lives_ok(
  $$select public.reschedule_booking('00000000-0000-0000-0000-00000000e208', '00000000-0000-0000-0000-00000000e309')$$,
  'n16_reschedule: the requester moves the session three days out'
);
select is(pg_temp.access_of('00000000-0000-0000-0000-00000000e208'),
  'too_early|2 days 23:50:00|no url',
  'n15_after_reschedule: the call now opens 10 minutes before the new start');
reset role;

select ok(
  (select p.prosecdef and p.proconfig = array['search_path=public, pg_temp']
     from pg_proc p where p.oid = 'public.get_call_access(uuid)'::regprocedure),
  'sec09_definer: get_call_access is security definer with a fixed search_path'
);

-- N-01: the tutor of this booking has not confirmed eligibility. It is open and has a room.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000e005', 'fixture-call-ineligible-tutor@pgtap.invalid');
insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-00000000e111', '00000000-0000-0000-0000-00000000e001', 'Call 11', 'claimed');
insert into public.bookings
  (id, request_id, requester_id, tutor_id, status, scheduled_start_utc, scheduled_end_utc, daily_room_url)
values
  ('00000000-0000-0000-0000-00000000e211', '00000000-0000-0000-0000-00000000e111',
   '00000000-0000-0000-0000-00000000e001', '00000000-0000-0000-0000-00000000e005', 'confirmed',
   now() - interval '5 minutes', now() + interval '55 minutes', 'https://example.test/room');
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000e005","role":"authenticated"}';
select throws_ok(
  $$select * from public.get_call_access('00000000-0000-0000-0000-00000000e211')$$,
  'P0001', 'not_allowed', 'n01_ineligible: age_eligibility_confirmed = false gets no call access'
);
set local request.jwt.claims to '{"role":"authenticated"}';
select throws_ok(
  $$select * from public.get_call_access('00000000-0000-0000-0000-00000000e211')$$,
  'P0001', 'not_allowed', 'n05_no_user: a token without a user gets no call access'
);
reset role;

select * from finish();
rollback;
