-- PRD §3, §7. Proves R-03, N-17, SEC-05, SEC-09 for the two scheduled jobs.
begin;
select plan(17);

create temporary view scheduled as
  select jobname, schedule, active, command,
         replace(jobname, case jobname
           when 'materialize-availability-nightly' then '-nightly'
           else '-daily'
         end, '') as function_name
    from cron.job
   where jobname in ('materialize-availability-nightly', 'expire-requests-daily');

select is(
  (select count(*) from cron.job where jobname = 'materialize-availability-nightly'), 1::bigint,
  'r03_materialize: exactly one job'
);
select is(
  (select count(*) from cron.job where jobname = 'expire-requests-daily'), 1::bigint,
  'r03_expire: exactly one job'
);
select is(
  (select schedule from scheduled where jobname = 'materialize-availability-nightly'), '0 3 * * *',
  'r03_materialize: runs at 03:00 UTC'
);
select is(
  (select schedule from scheduled where jobname = 'expire-requests-daily'), '30 3 * * *',
  'r03_expire: runs at 03:30 UTC'
);
select ok(
  (select count(*) = 2 and bool_and(active) from scheduled),
  'r03_active: both jobs are active'
);

select ok(
  (select count(*) = 2
      and bool_and(command like '%/functions/v1/' || function_name || '''%')
     from scheduled),
  'r03_target: each job calls its own function'
);
select ok(
  (select bool_and(command like '%vault.decrypted_secrets%') from scheduled),
  'sec05_vault: each job reads from Vault'
);
select ok(
  (select bool_and(command like '%name = ''project_url''%') from scheduled),
  'sec05_url_by_name: the base URL is read by name'
);
select ok(
  (select bool_and(
     command like '%''x-cron-secret'', (select decrypted_secret from vault.decrypted_secrets where name = ''cron_secret'')%'
   ) from scheduled),
  'sec09_secret_by_name: the x-cron-secret header comes from Vault'
);

select ok(
  (select bool_and(command !~* '://|supabase\.(co|in)|localhost|127\.0\.0\.1|host\.docker\.internal')
     from scheduled),
  'n17_no_host: no job holds a literal URL host'
);
select ok(
  (select bool_and(command !~ 'eyJ|sb_secret') from scheduled),
  'n17_no_key: no job holds a string shaped like a key'
);
-- Any new quoted literal, such as a pasted secret, fails here.
select is_empty(
  $$select s.jobname, m.literal[1]
      from scheduled s
     cross join lateral regexp_matches(s.command, '''([^'']*)''', 'g') as m(literal)
     where m.literal[1] not in (
       'project_url', 'cron_secret', 'Content-Type', 'application/json', 'x-cron-secret', '{}',
       '/functions/v1/' || s.function_name
     )$$,
  'n17_known_literals_only: the commands hold no other quoted value'
);

-- Scheduling a name again replaces the job instead of adding one.
select cron.schedule(jobname, schedule, command) from scheduled;
select is(
  (select count(*) from scheduled), 2::bigint,
  'r03_idempotent: scheduling both names again keeps one job each'
);

set local role anon;
select throws_ok($$select jobname from cron.job$$, '42501', null, 'anon_denied: cron.job');
select throws_ok(
  $$select name from vault.decrypted_secrets$$, '42501', null, 'anon_denied: vault secrets'
);
reset role;

set local role authenticated;
select throws_ok($$select jobname from cron.job$$, '42501', null, 'authenticated_denied: cron.job');
select throws_ok(
  $$select name from vault.decrypted_secrets$$,
  '42501', null, 'authenticated_denied: vault secrets'
);
reset role;

select * from finish();
rollback;
