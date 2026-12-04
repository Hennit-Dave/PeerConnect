-- PRD §3, §7. Implements R-03, L-12, N-17, B-01; SEC-05, SEC-07, SEC-09, DB-12.
--
-- Why: the jobs in 20261204201033 built the HTTP call inline. With the Vault secret project_url
-- missing, Postgres rejected the queued row and echoed the request headers, including the start
-- of the cron secret, into cron.job_run_details.return_message and the database log.
-- Both jobs now call one function that checks the two Vault values first and raises only fixed
-- messages.
--
-- On the hosted project Dave still creates the Vault secrets project_url and cron_secret by hand.
-- Running a job's stored command (execute job.command) still forces a run.
-- Both job names are unchanged, so scheduling them here replaces the earlier commands.

create function private.invoke_edge_function(p_function text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
  v_request bigint;
begin
  if p_function is null or p_function not in ('materialize-availability', 'expire-requests') then
    raise exception 'unknown_function';
  end if;

  select s.decrypted_secret into v_url
    from vault.decrypted_secrets s where s.name = 'project_url';
  select s.decrypted_secret into v_secret
    from vault.decrypted_secrets s where s.name = 'cron_secret';
  if coalesce(v_url, '') = '' or coalesce(v_secret, '') = '' then
    raise exception 'cron_not_configured';
  end if;

  begin
    v_request := net.http_post(
      url := pg_catalog.rtrim(v_url, '/') || '/functions/v1/' || p_function,
      headers := pg_catalog.jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', v_secret
      ),
      body := '{}'::jsonb
    );
  exception
    -- Any error from the call may quote its arguments, so only a fixed message leaves here.
    when others then
      raise exception 'cron_call_failed';
  end;

  return v_request;
end;
$$;

-- The jobs run as the role that scheduled them, which owns this function. Nobody else needs it.
revoke execute on function private.invoke_edge_function(text) from public, anon, authenticated;

select cron.schedule(
  'materialize-availability-nightly',
  '0 3 * * *',
  $$select private.invoke_edge_function('materialize-availability')$$
);

select cron.schedule(
  'expire-requests-daily',
  '30 3 * * *',
  $$select private.invoke_edge_function('expire-requests')$$
);
