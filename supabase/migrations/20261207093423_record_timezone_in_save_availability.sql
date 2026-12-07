-- PRD §7. Implements N-20, SEC-12; DB-12, N-23.
-- save_availability also records the tutor's zone in profiles.timezone, and tutors who
-- saved hours before this column existed get theirs from those hours.

-- Same signature, so create or replace keeps the existing execute rights.
create or replace function public.save_availability(p_timezone text, p_ranges jsonb)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := private.require_eligible_user();
  v_zone text := btrim(p_timezone);
  v_open integer;
begin
  if p_timezone is null
     or char_length(v_zone) < 1
     or char_length(v_zone) > 100
     or not exists (
       select 1
       from pg_catalog.pg_timezone_names n
       where n.name = v_zone
     )
  then
    raise exception 'invalid_timezone';
  end if;

  if p_ranges is null or jsonb_typeof(p_ranges) <> 'array' then
    raise exception 'invalid_ranges';
  end if;

  if jsonb_array_length(p_ranges) > 21 then
    raise exception 'invalid_ranges';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_ranges) as elem
    where jsonb_typeof(elem) is distinct from 'object'
       or jsonb_typeof(elem -> 'day_of_week') is distinct from 'number'
       or (elem ->> 'day_of_week') !~ '^[0-6]$'
       or jsonb_typeof(elem -> 'start') is distinct from 'string'
       or jsonb_typeof(elem -> 'end') is distinct from 'string'
       or (elem ->> 'start') !~ '^([01][0-9]|2[0-3]):(00|15|30|45)$'
       or (elem ->> 'end') !~ '^([01][0-9]|2[0-3]):(00|15|30|45)$'
  ) then
    raise exception 'invalid_ranges';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_ranges) as elem
    where (elem ->> 'end')::time <= (elem ->> 'start')::time
       or (elem ->> 'end')::time - (elem ->> 'start')::time < interval '60 minutes'
  ) then
    raise exception 'invalid_ranges';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_ranges) as elem
    group by elem ->> 'day_of_week'
    having count(*) > 3
  ) then
    raise exception 'invalid_ranges';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_ranges) with ordinality as a(elem, idx)
    join jsonb_array_elements(p_ranges) with ordinality as b(elem, idx)
      on a.elem ->> 'day_of_week' = b.elem ->> 'day_of_week'
     and a.idx < b.idx
    where (a.elem ->> 'start')::time <= (b.elem ->> 'end')::time
      and (b.elem ->> 'start')::time <= (a.elem ->> 'end')::time
  ) then
    raise exception 'invalid_ranges';
  end if;

  -- Every check has passed. Record the tutor's zone in the same transaction (PRD §7).
  update public.profiles p
     set timezone = v_zone
   where p.id = caller;

  delete from public.availability_templates t
  where t.tutor_id = caller;

  insert into public.availability_templates (
    tutor_id, day_of_week, local_start_time, local_end_time, timezone
  )
  select
    caller,
    (elem ->> 'day_of_week')::smallint,
    (elem ->> 'start')::time,
    (elem ->> 'end')::time,
    v_zone
  from jsonb_array_elements(p_ranges) as elem;

  delete from public.availability_slots s
  where s.tutor_id = caller
    and s.is_booked = false
    and s.start_utc > now();

  perform private.materialize_slots(caller);

  select count(*)::integer into v_open
  from public.availability_slots s
  where s.tutor_id = caller
    and s.is_booked = false
    and s.start_utc > now()
    and s.start_utc < now() + interval '14 days';

  return v_open;
end;
$$;

-- A function so the pgTAP test runs the same statement the migration runs.
-- A tutor with rows in more than one zone gets the alphabetically first. A row stored before
-- the hardening migration may name an unknown zone, so only known names are copied.
create or replace function private.backfill_profile_timezones()
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  with valid_zones as materialized (
    select n.name from pg_catalog.pg_timezone_names n
  ), chosen as (
    select t.tutor_id, min(btrim(t.timezone)) as timezone
    from public.availability_templates t
    where btrim(t.timezone) in (select z.name from valid_zones z)
    group by t.tutor_id
  )
  update public.profiles p
     set timezone = c.timezone
    from chosen c
   where p.id = c.tutor_id
     and p.timezone is null;
$$;

revoke execute on function private.backfill_profile_timezones() from public, anon, authenticated;

select private.backfill_profile_timezones();
