-- PRD §9. Implements R-10, DB-13, SEC-07, SEC-09, DB-12, C-08.
--
-- Why: create-video-room is called from a trigger, and it needs the booking id in the request
-- body. The one checked HTTP function from 20261204204042 sent '{}' only. It now takes an
-- optional JSON body, and its allow-list adds create-video-room. Everything else is the same:
-- the Vault reads, the x-cron-secret header and the fixed error messages, so no header or secret
-- is ever echoed into a log.
--
-- The old one-argument signature is dropped in the same migration, so no second overload stays
-- callable. The two cron jobs call it with one argument and keep working through the default.

drop function private.invoke_edge_function(text);

create function private.invoke_edge_function(p_function text, p_body jsonb default '{}'::jsonb)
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
     or p_function not in ('materialize-availability', 'expire-requests', 'create-video-room') then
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
      body := coalesce(p_body, '{}'::jsonb)
    );
  exception
    -- Any error from the call may quote its arguments, so only a fixed message leaves here.
    when others then
      raise exception 'cron_call_failed';
  end;

  return v_request;
end;
$$;

-- The jobs and the triggers run as the role that owns this function. Nobody else needs it.
revoke execute on function private.invoke_edge_function(text, jsonb) from public, anon, authenticated;
