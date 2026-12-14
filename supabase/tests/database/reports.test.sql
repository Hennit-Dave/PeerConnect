-- PRD §12. Proves R-13, R-12, N-01, N-05, N-19, DB-05, DB-06, DB-17, DB-18, SEC-02, SEC-07 for
-- reports: clients only insert, as themselves, about another person, and about a booking only
-- when it is the two people's own. The alert carries ids only and never loses a report.
begin;
select plan(51);

-- Ids: f0xx users, f1xx requests, f2xx bookings.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000f001', 'fixture-report-requester@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f002', 'fixture-report-tutor@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f003', 'fixture-report-stranger@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f004', 'fixture-report-suspended@pgtap.invalid'),
  ('00000000-0000-0000-0000-00000000f005', 'fixture-report-ineligible@pgtap.invalid');

update public.profiles set age_eligibility_confirmed = true
 where id in ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002',
              '00000000-0000-0000-0000-00000000f003', '00000000-0000-0000-0000-00000000f004');
update public.profiles set is_suspended = true
 where id = '00000000-0000-0000-0000-00000000f004';

insert into public.requests (id, requester_id, description, status) values
  ('00000000-0000-0000-0000-00000000f101', '00000000-0000-0000-0000-00000000f001', 'Confirmed', 'claimed'),
  ('00000000-0000-0000-0000-00000000f102', '00000000-0000-0000-0000-00000000f001', 'Cancelled', 'claimed');
insert into public.bookings (id, request_id, requester_id, tutor_id, status) values
  ('00000000-0000-0000-0000-00000000f201', '00000000-0000-0000-0000-00000000f101',
   '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002', 'confirmed'),
  ('00000000-0000-0000-0000-00000000f202', '00000000-0000-0000-0000-00000000f102',
   '00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002', 'cancelled');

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
do $$
begin
  perform pg_temp.set_vault('http://edge.invalid/', 'canary-secret-for-test');
end;
$$;
create temporary table queue_before as
  select count(*) as total, coalesce(max(id), 0) as last_id from net.http_request_queue;

-- Shape and privileges.
select ok(
  (select relrowsecurity from pg_class where oid = 'public.reports'::regclass),
  'n05_rls_enabled: RLS is on'
);
select columns_are(
  'public', 'reports',
  array['id', 'reporter_id', 'reported_user_id', 'booking_id', 'reason', 'status', 'created_at'],
  'l10_columns: exactly the PRD columns'
);
select enum_has_labels(
  'public', 'report_status', array['open', 'reviewed', 'actioned'],
  'l11_enum: exactly the three PRD values'
);
select is(
  (select count(*) from pg_constraint
    where conrelid = 'public.reports'::regclass and contype = 'f' and confdeltype = 'r'),
  3::bigint, 'db18_restrict: all three foreign keys are ON DELETE RESTRICT'
);
select results_eq(
  $$select policyname::text collate "default", cmd collate "default", roles::text collate "default" from pg_policies
     where schemaname = 'public' and tablename = 'reports'$$,
  $$values ('reports_insert_reporter', 'INSERT', '{authenticated}')$$,
  'db05_policies: one insert policy, for authenticated only'
);
select ok(
  not has_any_column_privilege('authenticated', 'public.reports', 'select')
  and not has_any_column_privilege('authenticated', 'public.reports', 'update')
  and not has_table_privilege('authenticated', 'public.reports', 'delete')
  and not has_table_privilege('authenticated', 'public.reports', 'truncate'),
  'db06_insert_only: authenticated holds no select, update, delete or truncate right'
);
select results_eq(
  $$select column_name::text collate "default" from information_schema.column_privileges
     where table_schema = 'public' and table_name = 'reports'
       and grantee = 'authenticated' and privilege_type = 'INSERT' order by 1$$,
  $$values ('booking_id'), ('reason'), ('reported_user_id')$$,
  'sec02_columns: a client can send only the person, the booking and the reason'
);
select ok(
  not has_any_column_privilege('anon', 'public.reports', 'select')
  and not has_any_column_privilege('anon', 'public.reports', 'insert')
  and not has_any_column_privilege('anon', 'public.reports', 'update')
  and not has_table_privilege('anon', 'public.reports', 'delete'),
  'db02_anon: anon holds no right'
);
select ok(
  (select p.prosecdef and p.proconfig = array['search_path=""']
     from pg_proc p where p.oid = 'private.request_report_alert()'::regprocedure)
  and not has_function_privilege('anon', 'private.request_report_alert()', 'execute')
  and not has_function_privilege('authenticated', 'private.request_report_alert()', 'execute'),
  'db12_definer: the trigger function is definer, with an empty search_path and no client grant'
);

-- Signed out.
set local role anon;
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', 'Rude')$$,
  '42501', null, 'anon_insert: a signed-out visitor cannot report'
);
select throws_ok(
  $$select id from public.reports$$,
  '42501', null, 'anon_select: a signed-out visitor cannot read reports'
);
reset role;

-- People who may not report at all.
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f004","role":"authenticated"}';
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', 'Rude')$$,
  '42501', null, 'n05_suspended: a suspended user cannot report'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f005","role":"authenticated"}';
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', 'Rude')$$,
  '42501', null, 'n01_ineligible: age_eligibility_confirmed = false cannot report'
);
set local request.jwt.claims to '{"role":"authenticated"}';
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', 'Rude')$$,
  '42501', null, 'n05_no_user: a token without a user cannot report'
);

-- Forged identity: first the missing grant, then the policy on its own.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f001","role":"authenticated"}';
select throws_ok(
  $$insert into public.reports (reporter_id, reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f003', '00000000-0000-0000-0000-00000000f002', 'Forged')$$,
  '42501', 'permission denied for table reports',
  'sec02_forged_grant: a client cannot send reporter_id at all'
);
reset role;
grant insert (reporter_id) on public.reports to authenticated;
set local role authenticated;
select throws_ok(
  $$insert into public.reports (reporter_id, reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f003', '00000000-0000-0000-0000-00000000f002', 'Forged')$$,
  '42501', 'new row violates row-level security policy for table "reports"',
  'sec02_forged_policy: the policy refuses a forged reporter_id too'
);
reset role;
revoke insert (reporter_id) on public.reports from authenticated;

-- Wrong person.
set local role authenticated;
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f001', 'Myself')$$,
  '23514', null, 'self: nobody can report themselves'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000ffff', 'Nobody')$$,
  '42501', null, 'unknown_person: the reported person must exist'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, booking_id, reason)
    values ('00000000-0000-0000-0000-00000000f003', '00000000-0000-0000-0000-00000000f201', 'Wrong person')$$,
  '42501', null, 'booking_wrong_person: the reported person must be the other participant'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, booking_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-00000000ffff', 'No booking')$$,
  '42501', null, 'booking_unknown: the booking must exist'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f003","role":"authenticated"}';
select throws_ok(
  $$insert into public.reports (reported_user_id, booking_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-00000000f201', 'Not mine')$$,
  '42501', null, 'booking_not_mine: a stranger cannot attach someone else''s booking'
);

-- Bad reasons and a client-set status.
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f001","role":"authenticated"}';
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', '')$$,
  '23514', null, 'db17_reason_empty: an empty reason is refused'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', E' \n\t ')$$,
  '23514', null, 'db17_reason_whitespace: a whitespace-only reason is refused'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', repeat('a', 1001))$$,
  '23514', null, 'db17_reason_1001: a 1001-character reason is refused'
);
select throws_ok(
  $$insert into public.reports (reported_user_id)
    values ('00000000-0000-0000-0000-00000000f002')$$,
  '23502', null, 'reason_required: a report without a reason is refused'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, reason, status)
    values ('00000000-0000-0000-0000-00000000f002', 'Rude', 'actioned')$$,
  '42501', null, 'status_client: a client cannot choose the status'
);
reset role;
select throws_ok(
  $$insert into public.reports (reporter_id, reported_user_id, reason, status)
    values ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f002', 'Rude', 'closed')$$,
  '22P02', null, 'l11_invalid_status: a status outside the enum is impossible'
);
select is(
  (select count(*) from public.reports where reporter_id::text like '00000000-0000-0000-0000-00000000f0%'),
  0::bigint, 'refused_rows: no refused report left a row'
);
select is(
  (select count(*) from net.http_request_queue), (select total from queue_before),
  'refused_alerts: no refused report queued an alert'
);

-- A report from a profile.
set local role authenticated;
select lives_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f003', 'SECRET-REASON-TEXT')$$,
  'profile_report: an eligible user reports someone from their profile'
);
reset role;
select results_eq(
  $$select reporter_id, booking_id, status::text from public.reports
     where reported_user_id = '00000000-0000-0000-0000-00000000f003'$$,
  $$values ('00000000-0000-0000-0000-00000000f001'::uuid, null::uuid, 'open'::text)$$,
  'sec02_reporter_from_session: the reporter came from the session, with no booking and status open'
);
select is(
  (select count(*) from net.http_request_queue), (select total + 1 from queue_before),
  'r13_fires_once: one report queues exactly one alert'
);
select ok(
  (select q.url = 'http://edge.invalid/functions/v1/notify-report'
      and q.headers ->> 'x-cron-secret' = 'canary-secret-for-test'
      and convert_from(q.body, 'UTF8')::jsonb = jsonb_build_object(
            'report_id', (select r.id from public.reports r
                           where r.reported_user_id = '00000000-0000-0000-0000-00000000f003'),
            'reporter_id', '00000000-0000-0000-0000-00000000f001',
            'reported_user_id', '00000000-0000-0000-0000-00000000f003',
            'booking_id', null)
     from net.http_request_queue q order by q.id desc limit 1),
  'r13_profile_body: the alert has the four ids, with a null booking'
);

-- A report from a booking, by each participant, and on a cancelled booking.
set local role authenticated;
select lives_ok(
  $$insert into public.reports (reported_user_id, booking_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-00000000f201', repeat('a', 1000))$$,
  'booking_report: the requester reports the tutor, with a 1000-character reason'
);
reset role;
select is(
  (select convert_from(q.body, 'UTF8')::jsonb ->> 'booking_id'
     from net.http_request_queue q order by q.id desc limit 1),
  '00000000-0000-0000-0000-00000000f201',
  'r13_booking_body: the alert has the booking id'
);
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f002","role":"authenticated"}';
select lives_ok(
  $$insert into public.reports (reported_user_id, booking_id, reason)
    values ('00000000-0000-0000-0000-00000000f001', '00000000-0000-0000-0000-00000000f202', 'Rude')$$,
  'booking_any_status: the tutor reports the requester on a cancelled booking'
);
reset role;
select ok(
  not exists (
    select 1 from net.http_request_queue q
     where q.id > (select last_id from queue_before)
       and convert_from(q.body, 'UTF8') ~ 'SECRET-REASON-TEXT|aaaa|Rude|pgtap'
  ),
  'sec07_ids_only: no alert carries a reason or an email'
);

-- Across a block, in both directions.
insert into public.blocks (blocker_id, blocked_id) values
  ('00000000-0000-0000-0000-00000000f002', '00000000-0000-0000-0000-00000000f001');
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f001","role":"authenticated"}';
select lives_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f002', 'Blocked side')$$,
  'block_blocked_side: a blocked person can still report, so a block is never revealed'
);
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f002","role":"authenticated"}';
select lives_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f001', 'Blocker side')$$,
  'block_blocker_side: the person who blocked can report too'
);

-- No client reads, edits or removes a report, their own included.
select throws_ok(
  $$select id from public.reports where reporter_id = '00000000-0000-0000-0000-00000000f002'$$,
  '42501', null, 'db05_select: a reporter cannot read even their own reports'
);
select throws_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f001', 'Give it back') returning id$$,
  '42501', null, 'db05_returning: an insert cannot ask for the row back'
);
select throws_ok(
  $$update public.reports set status = 'reviewed'$$,
  '42501', null, 'db05_update: a client cannot update a report'
);
select throws_ok(
  $$delete from public.reports$$,
  '42501', null, 'db06_delete: a client cannot delete a report'
);
reset role;

-- The alert cannot be made: the report is saved all the same.
do $$
begin
  perform pg_temp.set_vault(null, null);
end;
$$;
create temporary table queue_mid as select count(*) as total from net.http_request_queue;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000f003","role":"authenticated"}';
select lives_ok(
  $$insert into public.reports (reported_user_id, reason)
    values ('00000000-0000-0000-0000-00000000f001', 'Vault is empty')$$,
  'r13_alert_fails: the report goes through while the alert cannot be made'
);
reset role;
select is(
  (select count(*) from public.reports
    where reporter_id = '00000000-0000-0000-0000-00000000f003' and reason = 'Vault is empty'),
  1::bigint, 'r13_alert_fails_saved: the report is saved'
);
select is(
  (select count(*) from net.http_request_queue), (select total from queue_mid),
  'r13_alert_fails_queue: nothing was queued'
);

-- The allow-list of the one HTTP function.
do $$
begin
  perform pg_temp.set_vault('http://edge.invalid/', 'canary-secret-for-test');
end;
$$;
select throws_ok(
  $$select private.invoke_edge_function('notify-everyone')$$,
  'P0001', 'unknown_function', 'allow_list_unknown: a name outside the list is still refused'
);
select lives_ok(
  $$select private.invoke_edge_function(f)
      from unnest(array['materialize-availability', 'expire-requests', 'create-video-room']) as f$$,
  'allow_list_existing: the three existing names still go through'
);
select ok(
  not has_function_privilege('anon', 'private.invoke_edge_function(text, jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'private.invoke_edge_function(text, jsonb)', 'execute'),
  'allow_list_revoked: clients still cannot call it'
);

-- Evidence survives (DB-18).
select throws_ok(
  $$delete from public.bookings where id = '00000000-0000-0000-0000-00000000f201'$$,
  '23503', null, 'db18_booking: deleting a reported booking is refused'
);
select throws_ok(
  $$delete from public.profiles where id = '00000000-0000-0000-0000-00000000f003'$$,
  '23503', null, 'db18_person: deleting a reported person is refused'
);

select * from finish();
rollback;
