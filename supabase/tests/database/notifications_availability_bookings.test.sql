-- PRD §4, §7, §15. Proves N-01, N-05, N-11, L-13, R-05, DB-05, DB-07 for notifications, availability, bookings.
begin;
select plan(23);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000401', 'fixture-req@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000402', 'fixture-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000403', 'fixture-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000404', 'fixture-suspended@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true;
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000404';

select ok((select relrowsecurity from pg_class where oid = 'public.notifications'::regclass), 'rls_enabled: notifications');
select ok((select relrowsecurity from pg_class where oid = 'public.availability_templates'::regclass), 'rls_enabled: availability_templates');
select ok((select relrowsecurity from pg_class where oid = 'public.availability_slots'::regclass), 'rls_enabled: availability_slots');
select ok((select relrowsecurity from pg_class where oid = 'public.bookings'::regclass), 'rls_enabled: bookings');

-- Seed fixture rows as superuser
insert into public.requests (id, requester_id, description, status)
values ('00000000-0000-0000-0000-000000000411', '00000000-0000-0000-0000-000000000401', 'Help', 'claimed');

insert into public.bookings (id, request_id, requester_id, tutor_id, status)
values (
  '00000000-0000-0000-0000-000000000412',
  '00000000-0000-0000-0000-000000000411',
  '00000000-0000-0000-0000-000000000401',
  '00000000-0000-0000-0000-000000000402',
  'confirmed'
);

insert into public.availability_slots (id, tutor_id, start_utc, end_utc, is_booked) values
  ('00000000-0000-0000-0000-000000000413', '00000000-0000-0000-0000-000000000402', now() + interval '1 day', now() + interval '1 day 1 hour', false);

insert into public.notifications (id, user_id, type, payload)
values ('00000000-0000-0000-0000-000000000414', '00000000-0000-0000-0000-000000000401', 'matching_request', '{}'::jsonb);

-- L-13: bookings.request_id UNIQUE
select throws_ok(
  $$insert into public.bookings (request_id, requester_id, tutor_id, status)
    values ('00000000-0000-0000-0000-000000000411',
            '00000000-0000-0000-0000-000000000401',
            '00000000-0000-0000-0000-000000000402', 'confirmed')$$,
  '23505', null,
  'l13_unique: duplicate bookings.request_id rejected'
);

-- R-05: no account_suspended notification type
select throws_ok(
  $$insert into public.notifications (user_id, type, payload)
    values ('00000000-0000-0000-0000-000000000401', 'account_suspended', '{}'::jsonb)$$,
  '23514', null,
  'r05_no_suspended_notification: account_suspended type rejected'
);

-- anon denied
set local role anon;
select throws_ok($$select id from public.bookings$$, '42501', null, 'anon_denied: bookings');
select throws_ok($$select id from public.notifications$$, '42501', null, 'anon_denied: notifications');
select throws_ok($$select id from public.availability_slots$$, '42501', null, 'anon_denied: availability_slots');
reset role;

-- N-11 & DB-05 & DB-07: stranger cannot read booking, notifications, or tutor slots
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000403","role":"authenticated"}';
select is_empty($$select id from public.bookings$$, 'n11_bookings: non-participant reads zero bookings');
select is_empty($$select id from public.notifications$$, 'notifications: non-recipient reads zero notifications');
select is_empty($$select id from public.availability_slots$$, 'db07_slots: stranger reads zero tutor slots');
select throws_ok(
  $$insert into public.bookings (request_id, requester_id, tutor_id)
    values ('00000000-0000-0000-0000-000000000411',
            '00000000-0000-0000-0000-000000000403',
            '00000000-0000-0000-0000-000000000402')$$,
  '42501', null,
  'db05_bookings_no_insert: client cannot insert bookings directly'
);
select throws_ok(
  $$insert into public.notifications (user_id, type)
    values ('00000000-0000-0000-0000-000000000403', 'matching_request')$$,
  '42501', null,
  'db05_notifications_no_insert: client cannot insert notifications'
);
select throws_ok(
  $$update public.availability_slots set is_booked = true
    where id = '00000000-0000-0000-0000-000000000413'$$,
  '42501', null,
  'db05_slots_no_update: client cannot update availability_slots'
);
reset role;

-- Requester on confirmed booking can read booking, own notification, and tutor's open slots
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000401","role":"authenticated"}';
select is((select count(*) from public.bookings), 1::bigint, 'n11_participant: requester reads own booking');
select is((select count(*) from public.availability_slots), 1::bigint, 'db07_requester_slots: requester reads tutor unbooked slot');
select lives_ok(
  $$update public.notifications set read_at = now()
    where id = '00000000-0000-0000-0000-000000000414'$$,
  'notifications: recipient can mark own notification read'
);
select ok(
  (select created_at is not null from public.notifications
    where id = '00000000-0000-0000-0000-000000000414'),
  'notifications_created_at_default: new notification gets created_at'
);
select throws_ok(
  $$update public.notifications set created_at = now() - interval '1 day'
    where id = '00000000-0000-0000-0000-000000000414'$$,
  '42501', null,
  'notifications_created_at_no_update: client cannot update created_at'
);
select throws_ok(
  $$insert into public.notifications (user_id, type, created_at)
    values ('00000000-0000-0000-0000-000000000401', 'matching_request', now())$$,
  '42501', null,
  'notifications_created_at_no_insert: client cannot insert created_at'
);
reset role;

-- Tutor owns availability_templates CRUD
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000402","role":"authenticated"}';
select lives_ok(
  $$insert into public.availability_templates (tutor_id, day_of_week, local_start_time, local_end_time, timezone)
    values ('00000000-0000-0000-0000-000000000402', 1, '09:00', '11:00', 'America/Chicago')$$,
  'availability_templates: owner can insert own template'
);
reset role;

-- Suspended user reads zero rows on bookings
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000404","role":"authenticated"}';
select is_empty($$select id from public.bookings$$, 'n05_suspended: suspended user reads zero bookings');
reset role;

select * from finish();
rollback;
