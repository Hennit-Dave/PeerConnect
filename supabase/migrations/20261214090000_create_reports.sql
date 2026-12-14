-- PRD §12. Implements R-13, L-10, L-11, L-12, N-01, N-05, N-19;
-- DB-01 to DB-06, DB-12, DB-16 to DB-18, DB-S02; SEC-02, SEC-07, SEC-09.
--
-- Clients can only insert. Nobody but the developer reads or edits a report, in the Supabase
-- table editor, so there is no SELECT, UPDATE or DELETE right, not even for the reporter.
--
-- Blocks are deliberately not checked. A refusal because of a block would tell the blocked
-- person that they were blocked, which no policy may do (R-12). A blocked person may report too.

create type public.report_status as enum ('open', 'reviewed', 'actioned');

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  -- Filled from the session, as in ratings.rater_id. Clients have no grant on it (SEC-02).
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  reported_user_id uuid not null references public.profiles (id) on delete restrict,
  -- NULL when the report was made from a profile.
  booking_id uuid references public.bookings (id) on delete restrict,
  reason text not null,
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  constraint reports_reason_length check (char_length(reason) <= 1000 and reason ~ '\S'),
  constraint reports_other_person check (reporter_id <> reported_user_id)
);

create index reports_reporter_id_idx on public.reports (reporter_id);
create index reports_reported_user_id_idx on public.reports (reported_user_id);
create index reports_booking_id_idx on public.reports (booking_id);

alter table public.reports enable row level security;

revoke all on public.reports from anon, authenticated;
grant insert (reported_user_id, booking_id, reason) on public.reports to authenticated;

-- The booking's status does not matter: a report can follow a cancelled or missed session.
create policy reports_insert_reporter on public.reports
  for insert to authenticated
  with check (
    private.is_active_user()
    and private.is_eligible_user()
    and reporter_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = reports.reported_user_id)
    and (
      booking_id is null
      or exists (
        select 1
        from public.bookings b
        where b.id = reports.booking_id
          and (
            (b.requester_id = reports.reporter_id and b.tutor_id = reports.reported_user_id)
            or (b.tutor_id = reports.reporter_id and b.requester_id = reports.reported_user_id)
          )
      )
    )
  );

-- The one checked HTTP function from 20261210200000, with notify-report added to its allow-list.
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
       'materialize-availability', 'expire-requests', 'create-video-room', 'notify-report'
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

-- Asks notify-report to alert the developer (R-13). Ids only, never the reason (SEC-07).
-- The alert is best effort: a failure to queue it never loses the report, and only one fixed
-- warning, with no arguments, is raised.
create function private.request_report_alert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform private.invoke_edge_function(
      'notify-report',
      pg_catalog.jsonb_build_object(
        'report_id', new.id,
        'reporter_id', new.reporter_id,
        'reported_user_id', new.reported_user_id,
        'booking_id', new.booking_id
      )
    );
  exception
    when others then
      raise warning 'report_alert_request_failed';
  end;
  return null;
end;
$$;

revoke execute on function private.request_report_alert() from public, anon, authenticated;

create trigger reports_after_insert_alert
  after insert on public.reports
  for each row
  execute function private.request_report_alert();
