-- PRD §3, §7, §10. Proves R-03, N-17, SEC-05, SEC-07, SEC-09, DB-12 for the three scheduled jobs and
-- the one function they call.
begin;
select plan(44);

create temporary view scheduled as
  select jobname, schedule, active, command, username
    from cron.job
   where jobname in (
     'materialize-availability-nightly', 'expire-requests-daily', 'sweep-no-shows-hourly'
   );

create temporary view invoker as
  select pg_get_functiondef('private.invoke_edge_function(text, jsonb)'::regprocedure) as definition;

-- Everything an error would carry to the log or to cron.job_run_details.
create function pg_temp.failure_of(p_sql text)
returns table (message text, everything text)
language plpgsql
as $$
declare
  v_message text;
  v_detail text;
  v_hint text;
  v_context text;
begin
  execute p_sql;
  return query select 'no error'::text, 'no error'::text;
exception
  when others then
    get stacked diagnostics
      v_message = message_text,
      v_detail = pg_exception_detail,
      v_hint = pg_exception_hint,
      v_context = pg_exception_context;
    return query select v_message,
      concat_ws(' | ', v_message, nullif('detail: ' || v_detail, 'detail: '),
                nullif('hint: ' || v_hint, 'hint: '), v_context);
end;
$$;

-- Replaces both Vault values for the rest of this rolled-back test. A null leaves a name missing.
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

select is(
  (select count(*) from cron.job where jobname = 'materialize-availability-nightly'), 1::bigint,
  'r03_materialize: exactly one job'
);
select is(
  (select count(*) from cron.job where jobname = 'expire-requests-daily'), 1::bigint,
  'r03_expire: exactly one job'
);
select is(
  (select count(*) from cron.job where jobname = 'sweep-no-shows-hourly'), 1::bigint,
  'r03_sweep: exactly one job'
);
select is(
  (select schedule from scheduled where jobname = 'materialize-availability-nightly'), '0 3 * * *',
  'r03_materialize: runs at 03:00 UTC'
);
select is(
  (select schedule from scheduled where jobname = 'expire-requests-daily'), '30 3 * * *',
  'r03_expire: runs at 03:30 UTC'
);
select is(
  (select schedule from scheduled where jobname = 'sweep-no-shows-hourly'), '10 * * * *',
  'r03_sweep: runs every hour at minute 10'
);
select ok(
  (select count(*) = 3 and bool_and(active) from scheduled),
  'r03_active: all three jobs are active'
);

select is(
  (select command from scheduled where jobname = 'materialize-availability-nightly'),
  $$select private.invoke_edge_function('materialize-availability')$$,
  'r03_target_materialize: the command is only the call for its own function'
);
select is(
  (select command from scheduled where jobname = 'expire-requests-daily'),
  $$select private.invoke_edge_function('expire-requests')$$,
  'r03_target_expire: the command is only the call for its own function'
);
select is(
  (select command from scheduled where jobname = 'sweep-no-shows-hourly'),
  $$select private.invoke_edge_function('sweep-no-shows')$$,
  'r03_target_sweep: the command is only the call for its own function'
);
select ok(
  (select definition like '%''/functions/v1/'' || p_function%' from invoker),
  'r03_target_path: the function builds the path from its argument'
);

select ok(
  (select prosecdef and proconfig = array['search_path=""']
     from pg_proc where oid = 'private.invoke_edge_function(text, jsonb)'::regprocedure),
  'db12_definer: security definer with an empty search_path'
);
select is(
  (select count(*)
     from scheduled s
     join pg_proc p on p.proowner = s.username::regrole
    where p.oid = 'private.invoke_edge_function(text, jsonb)'::regprocedure),
  3::bigint,
  'db12_owner: all three jobs run as the role that owns the function'
);

select ok(
  (select definition like '%vault.decrypted_secrets%' from invoker),
  'sec05_vault: the function reads from Vault'
);
select ok(
  (select definition ~ 'into v_url\s+from vault\.decrypted_secrets s where s\.name = ''project_url'''
     from invoker),
  'sec05_url_by_name: the base URL is read by name'
);
select ok(
  (select definition ~ 'into v_secret\s+from vault\.decrypted_secrets s where s\.name = ''cron_secret'''
      and definition ~ '''x-cron-secret'', v_secret'
     from invoker),
  'sec09_secret_by_name: the x-cron-secret header comes from Vault'
);

select ok(
  (select bool_and(text !~* '://|supabase\.(co|in)|localhost|127\.0\.0\.1|host\.docker\.internal')
     from (select definition as text from invoker
           union all select command from scheduled) as held),
  'n17_no_host: neither the function nor a job holds a literal URL host'
);
-- The brackets keep these two search patterns from matching a scan of this file.
select ok(
  (select bool_and(text !~ '[e]yJ|[s]b_secret')
     from (select definition as text from invoker
           union all select command from scheduled) as held),
  'n17_no_key: neither the function nor a job holds a string shaped like a key'
);
-- Any new quoted literal, such as a pasted secret, fails here.
select is_empty(
  $$select m.literal[1]
      from invoker
     cross join lateral regexp_matches(invoker.definition, '''([^'']*)''', 'g') as m(literal)
     where m.literal[1] not in (
       '', 'materialize-availability', 'expire-requests', 'create-video-room', 'notify-report',
       'sweep-no-shows', 'project_url', 'cron_secret',
       'unknown_function', 'cron_not_configured', 'cron_call_failed', '/', '/functions/v1/',
       'Content-Type', 'application/json', 'x-cron-secret', '{}'
     )$$,
  'n17_known_literals_only: the function holds no other quoted value'
);

-- Scheduling a name again replaces the job instead of adding one.
do $$
begin
  perform cron.schedule(jobname, schedule, command) from scheduled;
end;
$$;
select results_eq(
  $$select jobname, count(*) from scheduled group by jobname order by jobname$$,
  $$values ('expire-requests-daily'::text, 1::bigint),
           ('materialize-availability-nightly'::text, 1::bigint),
           ('sweep-no-shows-hourly'::text, 1::bigint)$$,
  'r03_idempotent: rescheduling leaves exactly one row per job name'
);

set local role anon;
select throws_ok($$select jobname from cron.job$$, '42501', null, 'anon_denied: cron.job');
select throws_ok(
  $$select name from vault.decrypted_secrets$$, '42501', null, 'anon_denied: vault secrets'
);
select throws_ok(
  $$select private.invoke_edge_function('expire-requests')$$,
  '42501', null, 'anon_denied: invoke_edge_function'
);
reset role;

set local role authenticated;
select throws_ok($$select jobname from cron.job$$, '42501', null, 'authenticated_denied: cron.job');
select throws_ok(
  $$select name from vault.decrypted_secrets$$,
  '42501', null, 'authenticated_denied: vault secrets'
);
select throws_ok(
  $$select private.invoke_edge_function('expire-requests')$$,
  '42501', 'permission denied for function invoke_edge_function',
  'authenticated_denied: invoke_edge_function'
);
reset role;

select ok(
  not has_function_privilege('service_role', 'private.invoke_edge_function(text, jsonb)', 'execute'),
  'db12_service_role: service_role cannot execute it either'
);

-- From here on Vault holds a canary, so any echo of the secret is easy to spot.
do $$
begin
  perform pg_temp.set_vault('http://edge.invalid', 'canary-secret-for-test');
end;
$$;
create temporary table queue_before as select count(*) as total from net.http_request_queue;

select throws_ok(
  $$select private.invoke_edge_function('limit-chat-rate')$$,
  'P0001', 'unknown_function', 'r03_allow_list: a name outside the list is refused'
);
select throws_ok(
  $$select private.invoke_edge_function(null)$$,
  'P0001', 'unknown_function', 'r03_allow_list_null: a null name is refused'
);
select is(
  (select count(*) from net.http_request_queue), (select total from queue_before),
  'r03_allow_list_queue: a refused name queues no call'
);

-- Leak regression: project_url missing while the secret is present.
do $$
begin
  perform pg_temp.set_vault(null, 'canary-secret-for-test');
end;
$$;
create temporary table url_missing as
  select f.* from scheduled s cross join lateral pg_temp.failure_of(s.command) f
   where s.jobname = 'materialize-availability-nightly';
select is(
  (select message from url_missing), 'cron_not_configured',
  'sec07_url_missing: the job fails with the fixed message'
);
select ok(
  (select everything !~* 'canary|x-cron-secret|content-type|detail:|hint:' from url_missing),
  'sec07_url_missing_no_leak: no detail, hint, header or secret in the error'
);

do $$
begin
  perform pg_temp.set_vault('http://canary-url.invalid', null);
end;
$$;
create temporary table secret_missing as
  select f.* from scheduled s cross join lateral pg_temp.failure_of(s.command) f
   where s.jobname = 'expire-requests-daily';
select is(
  (select message from secret_missing), 'cron_not_configured',
  'sec07_secret_missing: the job fails with the fixed message'
);
select ok(
  (select everything !~* 'canary|x-cron-secret|content-type|detail:|hint:' from secret_missing),
  'sec07_secret_missing_no_leak: no detail, hint, header or URL in the error'
);

do $$
begin
  perform pg_temp.set_vault('', 'canary-secret-for-test');
end;
$$;
select throws_ok(
  $$select private.invoke_edge_function('expire-requests')$$,
  'P0001', 'cron_not_configured', 'sec07_empty_value: an empty value counts as missing'
);

-- A URL the HTTP extension rejects: its own error would quote the URL.
do $$
begin
  perform pg_temp.set_vault('http://[canary-url', 'canary-secret-for-test');
end;
$$;
create temporary table call_failed as
  select * from pg_temp.failure_of($$select private.invoke_edge_function('expire-requests')$$);
select is(
  (select message from call_failed), 'cron_call_failed',
  'sec07_call_failed: an error from the call becomes the fixed message'
);
select ok(
  (select everything !~* 'canary|x-cron-secret|content-type|detail:|hint:' from call_failed),
  'sec07_call_failed_no_leak: no argument of the call is echoed'
);
select is(
  (select count(*) from net.http_request_queue), (select total from queue_before),
  'r03_failures_queue: no failed attempt queued a call'
);

-- Allowed path. The transaction rolls back, so nothing is sent.
do $$
begin
  perform pg_temp.set_vault('http://edge.invalid/', 'canary-secret-for-test');
end;
$$;
create temporary table queued as
  select private.invoke_edge_function('expire-requests') as request_id;
select is(
  (select pg_typeof(request_id)::text || ':' || (request_id is not null)::text from queued),
  'bigint:true',
  'r03_call: the function returns the request id'
);
select is(
  (select count(*) from net.http_request_queue), (select total + 1 from queue_before),
  'r03_call_queue: exactly one call is queued'
);
select ok(
  (select q.url = 'http://edge.invalid/functions/v1/expire-requests'
      and q.headers = jsonb_build_object(
            'Content-Type', 'application/json', 'x-cron-secret', 'canary-secret-for-test')
      and convert_from(q.body, 'UTF8') = '{}'
     from net.http_request_queue q
     join queued on queued.request_id = q.id),
  'sec09_call_shape: URL without a double slash, secret header and empty JSON body'
);

-- The sweep's own stored command is accepted by the allow-list.
do $$
begin
  execute (select command from scheduled where jobname = 'sweep-no-shows-hourly');
end;
$$;
select is(
  (select count(*) from net.http_request_queue
    where url = 'http://edge.invalid/functions/v1/sweep-no-shows'),
  1::bigint,
  'r03_sweep_call: the hourly command queues one call to sweep-no-shows'
);

-- pg_net's default 5 s wait recorded hosted sweeps as timed out although they ran (R-03).
select ok(
  (select definition like '%timeout_milliseconds := 30000%' from invoker),
  'r03_timeout_definition: the function sets a 30 second wait on the call'
);
select is(
  (select timeout_milliseconds from net.http_request_queue
    where url = 'http://edge.invalid/functions/v1/sweep-no-shows'),
  30000,
  'r03_timeout_queue: the queued sweep call waits 30 seconds'
);

select * from finish();
rollback;
