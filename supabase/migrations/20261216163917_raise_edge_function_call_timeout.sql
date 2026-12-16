-- PRD §10. Implements R-03; keeps DB-12, SEC-07, SEC-09, N-17.
--
-- The scheduled jobs call their Edge Functions through private.invoke_edge_function. pg_net stops
-- waiting after its default 5 seconds, so on hosted every scheduled sweep-no-shows run since
-- 2026-12-15 is recorded as timed out with a NULL status, although the function boots and a
-- manual call returns 200. A wait of 30 seconds covers the function's cold start, so the recorded
-- status is the real one and a NULL status again means a real failure.
--
-- The definition from 20261214210000 with timeout_milliseconds added to net.http_post. Nothing
-- else changes: the allow-list, the Vault reads, the x-cron-secret header, the fixed error
-- messages, security definer, the empty search_path and the execute rights.
create or replace function private.invoke_edge_function(p_function text, p_body jsonb default '{}'::jsonb)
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
  if p_function is null
     or p_function not in (
       'materialize-availability', 'expire-requests', 'create-video-room', 'notify-report',
       'sweep-no-shows'
     ) then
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
      body := coalesce(p_body, '{}'::jsonb),
      timeout_milliseconds := 30000
    );
  exception
    -- Any error from the call may quote its arguments, so only a fixed message leaves here.
    when others then
      raise exception 'cron_call_failed';
  end;

  return v_request;
end;
$$;

revoke execute on function private.invoke_edge_function(text, jsonb) from public, anon, authenticated;
