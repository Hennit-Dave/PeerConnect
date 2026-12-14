-- PRD §12. The PRD sets no limit on reports; Dave chose one on 2026-12-14 (docs/QUESTIONS.md):
-- at most 10 reports per reporter in any 24 hours. Implements N-05, B-02, DB-12, DB-17, SEC-07,
-- in the shape of the open-request cap (N-13).
--
-- L-13 does not apply: reports has no unique constraint to re-verify. Policies, grants, checks
-- and the alert trigger are unchanged. reports_reporter_id_idx already serves the count (DB-S02).

create function private.enforce_report_cap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- A BEFORE trigger runs ahead of the insert policy and the checks. A row they will refuse goes
  -- on to them, so each refusal keeps its own error and nobody can take another person's lock.
  -- A row typed in by the developer has no caller, and is not capped.
  if new.reporter_id is distinct from (select auth.uid())
     or new.reporter_id = new.reported_user_id
     or not private.is_active_user()
     or not private.is_eligible_user() then
    return new;
  end if;

  -- One insert per reporter at a time. Without it, two at the same moment both count 9 and pass.
  -- The lock lasts until commit, and the count after it sees what the other insert saved.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtext('reports_cap'),
    pg_catalog.hashtext(new.reporter_id::text)
  );

  if (
    select count(*) from public.reports r
    where r.reporter_id = new.reporter_id
      and r.created_at > pg_catalog.now() - interval '24 hours'
  ) >= 10 then
    raise exception 'report_cap_reached';
  end if;

  return new;
end;
$$;

revoke execute on function private.enforce_report_cap() from public, anon, authenticated;

create trigger reports_cap_before_insert
  before insert on public.reports
  for each row
  execute function private.enforce_report_cap();
