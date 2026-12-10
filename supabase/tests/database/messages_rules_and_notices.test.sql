-- PRD §8, §15. Proves N-12, N-19; DB-17 (closed chats, 20/60s rate limit, new_message notice).
begin;
select plan(22);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000f101', 'fixture-rules-req@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f102', 'fixture-rules-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f103', 'fixture-rules-stranger@pgtap.invalid');

update public.profiles
   set age_eligibility_confirmed = true,
       policy_accepted_at = now();

insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-00000000f111', '00000000-0000-0000-0000-00000000f101', 'Completed booking req', 'claimed'),
  ('00000000-0000-0000-0000-00000000f112', '00000000-0000-0000-0000-00000000f101', 'Cancelled booking req', 'claimed'),
  ('00000000-0000-0000-0000-00000000f113', '00000000-0000-0000-0000-00000000f101', 'No show booking req', 'claimed'),
  ('00000000-0000-0000-0000-00000000f114', '00000000-0000-0000-0000-00000000f101', 'Rate A req', 'claimed'),
  ('00000000-0000-0000-0000-00000000f115', '00000000-0000-0000-0000-00000000f101', 'Rate B req', 'claimed'),
  ('00000000-0000-0000-0000-00000000f116', '00000000-0000-0000-0000-00000000f101', 'Old history req', 'claimed'),
  ('00000000-0000-0000-0000-00000000f117', '00000000-0000-0000-0000-00000000f101', 'Notice 1 req', 'claimed'),
  ('00000000-0000-0000-0000-00000000f118', '00000000-0000-0000-0000-00000000f101', 'Notice 2 req', 'claimed');

insert into public.bookings (id, request_id, requester_id, tutor_id, status) values
  ('00000000-0000-0000-0000-00000000f121', '00000000-0000-0000-0000-00000000f111',
    '00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f102', 'confirmed'),
  ('00000000-0000-0000-0000-00000000f122', '00000000-0000-0000-0000-00000000f112',
    '00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f102', 'cancelled'),
  ('00000000-0000-0000-0000-00000000f123', '00000000-0000-0000-0000-00000000f113',
    '00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f102', 'no_show'),
  ('00000000-0000-0000-0000-00000000f124', '00000000-0000-0000-0000-00000000f114',
    '00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f102', 'confirmed'),
  ('00000000-0000-0000-0000-00000000f125', '00000000-0000-0000-0000-00000000f115',
    '00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f102', 'confirmed'),
  ('00000000-0000-0000-0000-00000000f126', '00000000-0000-0000-0000-00000000f116',
    '00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f102', 'confirmed'),
  ('00000000-0000-0000-0000-00000000f127', '00000000-0000-0000-0000-00000000f117',
    '00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f102', 'confirmed'),
  ('00000000-0000-0000-0000-00000000f128', '00000000-0000-0000-0000-00000000f118',
    '00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f102', 'confirmed');

-- Seed one unread message before closing f121.
insert into public.messages (id, booking_id, sender_id, content) values
  ('00000000-0000-0000-0000-00000000f131', '00000000-0000-0000-0000-00000000f121',
    '00000000-0000-0000-0000-00000000f101', 'Thanks before closing');

update public.bookings set status = 'completed'
 where id = '00000000-0000-0000-0000-00000000f121';

-- 1-9. Closed bookings allow reading & marking read, reject inserts with chat_closed.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}';
select is(
  (select count(*)::integer from public.messages
    where booking_id = '00000000-0000-0000-0000-00000000f121'),
  1,
  'n12: requester can read completed booking chat'
);

set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f102","role":"authenticated"}';
select is(
  (select count(*)::integer from public.messages
    where booking_id = '00000000-0000-0000-0000-00000000f121'),
  1,
  'n12: tutor can read completed booking chat'
);

set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}';
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f121', 'after complete')$$,
  'P0001',
  'chat_closed',
  'n12: requester cannot insert into completed booking'
);

set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f102","role":"authenticated"}';
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f121', 'after complete')$$,
  'P0001',
  'chat_closed',
  'n12: tutor cannot insert into completed booking'
);
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f122', 'cancelled')$$,
  'P0001',
  'chat_closed',
  'n12: participant cannot insert into cancelled booking'
);
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f123', 'no_show')$$,
  'P0001',
  'chat_closed',
  'n12: participant cannot insert into no_show booking'
);

set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f103","role":"authenticated"}';
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f121', 'probe')$$,
  '42501',
  null,
  'n11: stranger gets RLS error, not chat_closed, on completed booking'
);

set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f102","role":"authenticated"}';
select lives_ok(
  $$update public.messages set read_at = now()
     where id = '00000000-0000-0000-0000-00000000f131'$$,
  'read_at: recipient can still mark read on completed booking'
);
reset role;
select isnt(
  (select read_at from public.messages where id = '00000000-0000-0000-0000-00000000f131'),
  null::timestamptz,
  'read_at: stored on completed booking'
);

-- 10-13. Rate limit: 20 messages per trailing 60s per booking.
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}';
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f124', '   ')$$,
  '23514',
  null,
  'n12: blank insert rejected by check before consuming rate limit'
);

select lives_ok(
  $$insert into public.messages (booking_id, content)
    select '00000000-0000-0000-0000-00000000f124', 'msg ' || gs::text
      from generate_series(1, 20) as gs$$,
  'n12: 20 messages within trailing 60s succeed'
);

set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f102","role":"authenticated"}';
select throws_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f124', 'msg 21')$$,
  'P0001',
  'rate_limited',
  'n12: 21st message on same booking within 60s raises rate_limited'
);
select lives_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f125', 'other booking ok')$$,
  'n12: rate limit is scoped per booking_id'
);
reset role;

insert into public.messages (booking_id, sender_id, content, created_at)
select
  '00000000-0000-0000-0000-00000000f126',
  '00000000-0000-0000-0000-00000000f101',
  'old ' || gs::text,
  now() - interval '61 seconds'
from generate_series(1, 20) as gs;

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}';
select lives_ok(
  $$insert into public.messages (booking_id, content)
    values ('00000000-0000-0000-0000-00000000f126', 'new window ok')$$,
  'n12: messages older than 60s do not block new inserts'
);
reset role;

-- 14-21. new_message notification coalesce & payload rules (PRD §15, DB-17).
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}';
insert into public.messages (booking_id, content)
values ('00000000-0000-0000-0000-00000000f127', 'Secret message text');
reset role;

select is(
  (select count(*)::integer from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000f102'
      and type = 'new_message'
      and payload ->> 'booking_id' = '00000000-0000-0000-0000-00000000f127'),
  1,
  'notice: first message writes one new_message notice to recipient'
);
select is(
  (select payload from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000f102'
      and type = 'new_message'
      and payload ->> 'booking_id' = '00000000-0000-0000-0000-00000000f127'),
  jsonb_build_object('booking_id', '00000000-0000-0000-0000-00000000f127'::uuid),
  'db17: notice payload contains booking_id only, never message text'
);
select is(
  (select count(*)::integer from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000f101'
      and type = 'new_message'
      and payload ->> 'booking_id' = '00000000-0000-0000-0000-00000000f127'),
  0,
  'notice: sender does not receive own new_message notice'
);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}';
insert into public.messages (booking_id, content)
values ('00000000-0000-0000-0000-00000000f127', 'Second message before read');
reset role;

select is(
  (select count(*)::integer from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000f102'
      and type = 'new_message'
      and payload ->> 'booking_id' = '00000000-0000-0000-0000-00000000f127'),
  1,
  'notice: second unread message on same booking does not duplicate unread notice'
);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f102","role":"authenticated"}';
insert into public.messages (booking_id, content)
values ('00000000-0000-0000-0000-00000000f127', 'Tutor reply');
reset role;

select is(
  (select count(*)::integer from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000f101'
      and type = 'new_message'
      and payload ->> 'booking_id' = '00000000-0000-0000-0000-00000000f127'),
  1,
  'notice: reply creates one new_message notice for requester'
);
select is(
  (select count(*)::integer from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000f102'
      and type = 'new_message'
      and payload ->> 'booking_id' = '00000000-0000-0000-0000-00000000f127'),
  1,
  'notice: tutor count unchanged by own reply'
);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f102","role":"authenticated"}';
update public.notifications
   set read_at = now()
 where user_id = '00000000-0000-0000-0000-00000000f102'
   and type = 'new_message'
   and read_at is null
   and payload ->> 'booking_id' = '00000000-0000-0000-0000-00000000f127';

set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}';
insert into public.messages (booking_id, content)
values ('00000000-0000-0000-0000-00000000f127', 'Third message after notice read');
reset role;

select is(
  (select count(*)::integer from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000f102'
      and type = 'new_message'
      and payload ->> 'booking_id' = '00000000-0000-0000-0000-00000000f127'),
  2,
  'notice: new message after clearing notice writes fresh unread notice'
);

set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-00000000f101","role":"authenticated"}';
insert into public.messages (booking_id, content)
values ('00000000-0000-0000-0000-00000000f128', 'Separate booking');
reset role;

select is(
  (select count(*)::integer from public.notifications
    where user_id = '00000000-0000-0000-0000-00000000f102'
      and type = 'new_message'
      and read_at is null
      and payload ->> 'booking_id' in (
        '00000000-0000-0000-0000-00000000f127',
        '00000000-0000-0000-0000-00000000f128'
      )),
  2,
  'notice: distinct bookings each hold their own unread notice'
);

select * from finish();
rollback;
