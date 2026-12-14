-- PRD §12. Proves Dave's cap of 2026-12-14 (docs/QUESTIONS.md), with N-01, N-05, B-02, DB-05,
-- DB-06, DB-12, SEC-02 and SEC-07: 10 reports per reporter in any 24 hours, and no older refusal
-- weakened. Two inserts at the same moment need two sessions, so that check is outside pgTAP.
begin;
select plan(39);

-- Ids: c0xx users, c1xx requests, c2xx bookings.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000c001', 'fixture-cap-reporter@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000c002', 'fixture-cap-reported@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000c003', 'fixture-cap-second-reporter@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000c004', 'fixture-cap-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000c005', 'fixture-cap-ineligible@pgtap.invalid');
update public.profiles set age_eligibility_confirmed = true
 where id in ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002',
              '00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-00000000c004');
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000c004';
insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-00000000c101', '00000000-0000-0000-0000-00000000c001', 'Claimed', 'claimed');
insert into public.bookings (id, request_id, requester_id, tutor_id, status) values
  ('00000000-0000-0000-0000-00000000c201', '00000000-0000-0000-0000-00000000c101',
   '00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002', 'confirmed');

-- The suspended and the ineligible person are already at the cap, so both refusals could apply.
insert into public.reports (reporter_id, reported_user_id, reason)
select p.id, '00000000-0000-0000-0000-00000000c002', 'Earlier'
  from public.profiles p, generate_series(1, 10)
 where p.id in ('00000000-0000-0000-0000-00000000c004', '00000000-0000-0000-0000-00000000c005');

-- Vault rows are inside this transaction, so the rollback restores the developer's own.
do $$
begin
  delete from vault.secrets where name in ('project_url', 'cron_secret');
  perform vault.create_secret('http://edge.invalid/', 'project_url');
  perform vault.create_secret('canary-secret-for-test', 'cron_secret');
end;
$$;
create temporary table queue_before as select count(*) as total from net.http_request_queue;

-- Shape and privileges.
select ok(
  (select p.prosecdef and p.proconfig = array['search_path=""']
     from pg_proc p where p.oid = 'private.enforce_report_cap()'::regprocedure)
  and not has_function_privilege('anon', 'private.enforce_report_cap()', 'execute')
  and not has_function_privilege('authenticated', 'private.enforce_report_cap()', 'execute'),
  'db12_definer: the trigger function is definer, with an empty search_path and no client grant'
);
select is(
  (select tgtype::int from pg_trigger
    where tgrelid = 'public.reports'::regclass and tgname = 'reports_cap_before_insert'),
  7, 'trigger_kind: it runs before insert, for each row, and on nothing else'
);
select results_eq(
  $$select policyname::text collate "default", cmd collate "default" from pg_policies
     where schemaname = 'public' and tablename = 'reports'$$,
  $$values ('reports_insert_reporter', 'INSERT')$$,
  'db05_policies: still one insert policy and no other'
);

-- Refused attempts come first, so the ten accepted below prove that none of them counted.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}';
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c001', 'Myself')$$,
  '23514', null, 'uncounted_self: a self-report is refused below the cap'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000ffff', 'Nobody')$$,
  '42501', null, 'uncounted_unknown: an unknown person is refused below the cap'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', ' ')$$,
  '23514', null, 'uncounted_blank: a blank reason is refused below the cap'
);

-- Odd ones from a profile, even ones from the booking.
select lives_ok(
  format(
    $$insert into public.reports (reported_user_id, booking_id, reason)
      values ('00000000-0000-0000-0000-00000000c002', %L, 'Report')$$,
    case when n % 2 = 0 then '00000000-0000-0000-0000-00000000c201' end
  ),
  format('cap_accepts_%s: report %s of 10 is accepted', n, n)
)
from generate_series(1, 10) as n;
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', 'SECRET-REASON-TEXT')$$,
  'P0001', 'report_cap_reached', 'cap_11_profile: the 11th, from a profile, is refused with the fixed code'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, booking_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-00000000c201', 'Again')$$,
  'P0001', 'report_cap_reached', 'cap_11_booking: the 11th, from a booking, is refused too'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c003', 'Someone else')$$,
  'P0001', 'report_cap_reached', 'cap_any_person: the cap is on the reporter, whoever is reported'
);
reset role;
select results_eq(
  $$select count(*), count(booking_id) from public.reports
     where reporter_id = '00000000-0000-0000-0000-00000000c001'$$,
  $$values (10::bigint, 5::bigint)$$,
  'cap_saves_nothing: ten rows, five of them from a booking, and none from a refusal'
);
select is(
  (select count(*) from net.http_request_queue), (select total + 10 from queue_before),
  'r13_alerts: one alert for each saved report and none for a refused one'
);

-- At the cap, every older refusal still answers first, with its own error.
set local role authenticated;
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c001', 'Myself')$$,
  '23514', null, 'at_cap_self: a self-report is still refused as a self-report'
);
select throws_ok(
  $$insert into public.reports (reporter_id, reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-00000000c002', 'Forged')$$,
  '42501', 'permission denied for table reports',
  'at_cap_forged_grant: a client still cannot send reporter_id'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, reason, created_at)
    values ('00000000-0000-0000-0000-00000000c002', 'Backdated', now() - interval '2 days')$$,
  '42501', 'permission denied for table reports',
  'at_cap_backdated: a client cannot choose created_at to slip under the cap'
);
reset role;
grant insert (reporter_id) on public.reports to authenticated;
set local role authenticated;
select throws_ok(
  $$insert into public.reports (reporter_id, reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c003', '00000000-0000-0000-0000-00000000c002', 'Forged')$$,
  '42501', 'new row violates row-level security policy for table "reports"',
  'at_cap_forged_policy: the policy still refuses a forged reporter_id'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}';
select throws_ok(
  $$insert into public.reports (reporter_id, reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c001', '00000000-0000-0000-0000-00000000c002', 'Forged')$$,
  '42501', 'new row violates row-level security policy for table "reports"',
  'sec07_forged_probe: forging a capped reporter does not show that they are at the cap'
);
reset role;
revoke insert (reporter_id) on public.reports from authenticated;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c004","role":"authenticated"}';
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', 'Rude')$$,
  '42501', null, 'n05_suspended: a suspended person at the cap is refused by RLS'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c005","role":"authenticated"}';
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', 'Rude')$$,
  '42501', null, 'n01_ineligible: an ineligible person at the cap is refused by RLS'
);
reset role;
set local role anon;
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', 'Rude')$$,
  '42501', null, 'anon_insert: a signed-out visitor cannot report'
);
reset role;

-- Another reporter is not affected, and one statement with many rows cannot jump the cap.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c003","role":"authenticated"}';
select lives_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', 'First')$$,
  'other_reporter: one person''s count does not touch another''s'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    select '00000000-0000-0000-0000-00000000c002'::uuid, 'Bulk' from generate_series(1, 10)$$,
  'P0001', 'report_cap_reached', 'bulk_over: one statement that would reach 11 is refused'
);
select lives_ok(
  $$insert into public.reports (reported_user_id, reason)
    select '00000000-0000-0000-0000-00000000c002'::uuid, 'Bulk' from generate_series(1, 9)$$,
  'bulk_exact: one statement that reaches exactly 10 is accepted, so the refused one saved nothing'
);
reset role;

-- The window: 24 hours old no longer counts, one second less still does.
update public.reports set created_at = now() - interval '24 hours'
 where reporter_id = '00000000-0000-0000-0000-00000000c001';
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000c001","role":"authenticated"}';
select lives_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', 'Next day')$$,
  'window_old: ten reports that are 24 hours old do not count'
);
reset role;
update public.reports set created_at = now() - interval '24 hours' + interval '1 second'
 where id in (
   select id from public.reports
    where reporter_id = '00000000-0000-0000-0000-00000000c001' and reason = 'Report' limit 9
 );
set local role authenticated;
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', 'Too many')$$,
  'P0001', 'report_cap_reached', 'window_recent: ten recent ones refuse the next, next to an old one'
);
reset role;

-- A block changes nothing: the same answers, on both sides of the cap.
insert into public.blocks (blocker_id, blocked_id) values
  ('00000000-0000-0000-0000-00000000c002', '00000000-0000-0000-0000-00000000c001');
set local role authenticated;
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', 'Blocked, at the cap')$$,
  'P0001', 'report_cap_reached', 'r12_block_at_cap: a block does not change the refusal'
);
reset role;
update public.reports set created_at = now() - interval '2 days'
 where reporter_id = '00000000-0000-0000-0000-00000000c001';
set local role authenticated;
select lives_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000c002', 'Blocked, below the cap')$$,
  'r12_block_below_cap: a blocked person below the cap can still report'
);

-- Clients still only insert.
select throws_ok(
  $$select id from public.reports$$, '42501', null, 'db05_select: a client cannot read reports'
);
select throws_ok(
  $$update public.reports set created_at = now() - interval '2 days'$$,
  '42501', null, 'db05_update: a client cannot age their reports out of the window'
);
select throws_ok(
  $$delete from public.reports$$, '42501', null, 'db06_delete: a client cannot delete reports'
);
reset role;

select * from finish();
rollback;
