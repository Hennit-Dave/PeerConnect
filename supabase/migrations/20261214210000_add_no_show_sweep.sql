-- PRD §10. Implements N-10, R-01, R-03, L-11, L-12, B-01; DB-12, SEC-07, SEC-09, CS-S16.
--
-- public.sweep_no_shows is the only code that sets a booking to 'no_show' (N-10). The status
-- alone is the record: no notification (R-05) and no penalty follow.
--
-- Called hourly by the sweep-no-shows Edge Function. The guard sits in the WHERE and uses the
-- database clock, so a second run changes nothing, completed and cancelled bookings are never
-- touched, and a booking still waiting for a time is left alone (R-01). complete_booking and
-- cancel_booking lock the row first, so whichever commits first wins and the other finds the
-- booking no longer confirmed.

create function public.sweep_no_shows()
returns integer
language sql
security definer
set search_path = public, pg_temp
as $$
  with swept as (
    update public.bookings b
       set status = 'no_show'
     where b.status = 'confirmed'
       and b.scheduled_end_utc is not null
       and b.scheduled_end_utc < now() - interval '1 hour'
    returning 1
  )
  select count(*)::integer from swept;
$$;

revoke execute on function public.sweep_no_shows() from public, anon, authenticated;
grant execute on function public.sweep_no_shows() to service_role;

-- The one checked HTTP function from 20261214090000, with sweep-no-shows added to its allow-list.
-- Nothing else changes: the Vault reads, the x-cron-secret header and the fixed error messages.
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

revoke execute on function private.invoke_edge_function(text, jsonb) from public, anon, authenticated;

-- Hourly (PRD §10), at minute 10 so it does not share the top of the hour with the other jobs.
select cron.schedule(
  'sweep-no-shows-hourly',
  '10 * * * *',
  $$select private.invoke_edge_function('sweep-no-shows')$$
);
