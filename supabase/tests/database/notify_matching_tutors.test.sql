-- PRD §4. Proves N-08, N-19, DB-12, DB-17 for private.notify_matching_tutors via create_request.
begin;
select plan(10);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000901', 'fixture-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000902', 'fixture-tutor-one@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000903', 'fixture-tutor-both@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000904', 'fixture-blocked-by-req@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000905', 'fixture-blocked-req@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000906', 'fixture-suspended-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000907', 'fixture-seeking-only@pgtap.invalid'),
  ('00000000-0000-0000-0000-000000000908', 'fixture-unrelated-tutor@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true;
update public.profiles
   set is_suspended = true
 where id = '00000000-0000-0000-0000-000000000906';

insert into public.subjects (id, name, normalized_name) values
  ('00000000-0000-0000-0000-000000000911', 'Calculus One', 'calculus one'),
  ('00000000-0000-0000-0000-000000000912', 'Calculus Two', 'calculus two'),
  ('00000000-0000-0000-0000-000000000913', 'Art History', 'art history');

insert into public.user_subjects (user_id, subject_id, role) values
  -- Requester also tutors Calculus One (must NOT notify self)
  ('00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000911', 'tutor'),
  -- Matches 1 subject
  ('00000000-0000-0000-0000-000000000902', '00000000-0000-0000-0000-000000000911', 'tutor'),
  -- Matches BOTH subjects (must receive exactly 1 notification)
  ('00000000-0000-0000-0000-000000000903', '00000000-0000-0000-0000-000000000911', 'tutor'),
  ('00000000-0000-0000-0000-000000000903', '00000000-0000-0000-0000-000000000912', 'tutor'),
  -- Blocked tutors (each direction)
  ('00000000-0000-0000-0000-000000000904', '00000000-0000-0000-0000-000000000911', 'tutor'),
  ('00000000-0000-0000-0000-000000000905', '00000000-0000-0000-0000-000000000911', 'tutor'),
  -- Suspended tutor
  ('00000000-0000-0000-0000-000000000906', '00000000-0000-0000-0000-000000000911', 'tutor'),
  -- Seeking-only user
  ('00000000-0000-0000-0000-000000000907', '00000000-0000-0000-0000-000000000911', 'seeking'),
  -- Unrelated tutor
  ('00000000-0000-0000-0000-000000000908', '00000000-0000-0000-0000-000000000913', 'tutor');

insert into public.blocks (blocker_id, blocked_id) values
  ('00000000-0000-0000-0000-000000000901', '00000000-0000-0000-0000-000000000904'),
  ('00000000-0000-0000-0000-000000000905', '00000000-0000-0000-0000-000000000901');

-- Create request with both Calculus subjects as requester
set local role authenticated;
set local request.jwt.claims to
  '{"sub":"00000000-0000-0000-0000-000000000901","role":"authenticated"}';
select public.create_request(
  'Need help with integration by parts',
  '[]'::jsonb,
  array['00000000-0000-0000-0000-000000000911', '00000000-0000-0000-0000-000000000912']::uuid[]
);

-- Client cannot call private.notify_matching_tutors or insert into notifications directly
select throws_ok(
  $$select private.notify_matching_tutors('00000000-0000-0000-0000-000000000901')$$,
  '42501', null,
  'notify_private: signed-in client cannot call private.notify_matching_tutors'
);
select throws_ok(
  $$insert into public.notifications (user_id, type, payload)
    values ('00000000-0000-0000-0000-000000000902', 'matching_request', '{}'::jsonb)$$,
  '42501', null,
  'notify_no_client_insert: signed-in client cannot insert into notifications'
);
reset role;

select is(
  (select count(*) from public.notifications
    where user_id = '00000000-0000-0000-0000-000000000902'
      and type = 'matching_request'
      and payload = jsonb_build_object(
        'request_id',
        (select id from public.requests where requester_id = '00000000-0000-0000-0000-000000000901' limit 1)
      )),
  1::bigint,
  'notify_single_match: tutor matching 1 subject gets 1 notification with request_id payload'
);

select is(
  (select count(*) from public.notifications
    where user_id = '00000000-0000-0000-0000-000000000903'
      and type = 'matching_request'),
  1::bigint,
  'notify_multi_match_dedup: tutor matching 2 subjects gets exactly 1 notification'
);

select is(
  (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-000000000901'),
  0::bigint,
  'notify_skips_requester: requester gets 0 notifications'
);

select is(
  (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-000000000904'),
  0::bigint,
  'notify_skips_blocked_dir1: tutor blocked by requester gets 0 notifications'
);

select is(
  (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-000000000905'),
  0::bigint,
  'notify_skips_blocked_dir2: tutor who blocked requester gets 0 notifications'
);

select is(
  (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-000000000906'),
  0::bigint,
  'notify_skips_suspended: suspended tutor gets 0 notifications'
);

select is(
  (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-000000000907'),
  0::bigint,
  'notify_skips_seeking: seeking-only user gets 0 notifications'
);

select is(
  (select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-000000000908'),
  0::bigint,
  'notify_skips_unrelated: tutor of unrelated subject gets 0 notifications'
);

select * from finish();
rollback;
