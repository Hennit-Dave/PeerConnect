-- PRD §7. Implements SEC-02, SEC-12, B-02, N-05; DB-05, DB-12, DB-17.
-- Tutors write availability_templates directly (DB-05), so the table itself must
-- enforce what save_availability enforces.

alter table public.availability_templates
  add constraint availability_templates_min_length_check
    check (local_end_time - local_start_time >= interval '60 minutes'),
  add constraint availability_templates_quarter_hour_check
    check (
      mod(extract(minute from local_start_time), 15) = 0
      and extract(second from local_start_time) = 0
      and mod(extract(minute from local_end_time), 15) = 0
      and extract(second from local_end_time) = 0
    ),
  -- Postgres accepts 24:00 as a time. save_availability does not.
  add constraint availability_templates_before_midnight_check
    check (local_end_time < time '24:00');

create or replace function private.enforce_availability_template_rules()
returns trigger
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_zone text := btrim(new.timezone);
  v_self uuid;
begin
  -- BEFORE triggers run ahead of the RLS WITH CHECK, and this function reads past RLS.
  -- Refuse a foreign tutor_id first, or the errors below would reveal that tutor's hours.
  if current_setting('role', true) in ('anon', 'authenticated')
     and new.tutor_id is distinct from (select auth.uid())
  then
    raise exception using errcode = '42501', message = 'not_allowed';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_timezone_names n where n.name = v_zone
  ) then
    raise exception 'invalid_timezone';
  end if;
  new.timezone := v_zone;

  if tg_op = 'UPDATE' then
    v_self := old.id;
  end if;

  -- One writer per tutor at a time, so two parallel writes cannot both pass the counts.
  perform pg_advisory_xact_lock(
    hashtext('availability_templates'),
    hashtext(new.tutor_id::text)
  );

  if (
    select count(*) from public.availability_templates t
    where t.tutor_id = new.tutor_id and t.id is distinct from v_self
  ) >= 21 then
    raise exception 'invalid_ranges';
  end if;

  if (
    select count(*) from public.availability_templates t
    where t.tutor_id = new.tutor_id
      and t.day_of_week = new.day_of_week
      and t.id is distinct from v_self
  ) >= 3 then
    raise exception 'invalid_ranges';
  end if;

  if exists (
    select 1 from public.availability_templates t
    where t.tutor_id = new.tutor_id
      and t.day_of_week = new.day_of_week
      and t.id is distinct from v_self
      and new.local_start_time <= t.local_end_time
      and t.local_start_time <= new.local_end_time
  ) then
    raise exception 'invalid_ranges';
  end if;

  return new;
end;
$$;

revoke execute on function private.enforce_availability_template_rules()
  from public, anon, authenticated;

create trigger availability_templates_rules_before_write
  before insert or update on public.availability_templates
  for each row execute function private.enforce_availability_template_rules();

-- A row stored before this migration may name an unknown zone. Skip it, so one bad
-- row cannot abort the run for every tutor. Grants carry over from the earlier definition.
create or replace function private.materialize_slots(
  p_tutor uuid,
  p_now timestamptz default now()
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  inserted integer;
begin
  with valid_zones as materialized (
    select n.name from pg_catalog.pg_timezone_names n
  ), templates as materialized (
    -- Materialized so no unknown zone reaches "at time zone" below.
    select t.tutor_id, t.day_of_week, t.local_start_time, t.local_end_time, t.timezone
    from public.availability_templates t
    where (p_tutor is null or t.tutor_id = p_tutor)
      and t.timezone in (select z.name from valid_zones z)
  ), candidates as (
    select
      t.tutor_id,
      (
        (
          ((p_now at time zone t.timezone)::date + g.n)
          + t.local_start_time
          + (k.hour_index * interval '1 hour')
        ) at time zone t.timezone
      ) as start_utc,
      (
        (
          ((p_now at time zone t.timezone)::date + g.n)
          + t.local_start_time
          + ((k.hour_index + 1) * interval '1 hour')
        ) at time zone t.timezone
      ) as end_utc
    from templates t
    cross join generate_series(0, 14) as g(n)
    cross join lateral generate_series(
      0,
      floor(extract(epoch from (t.local_end_time - t.local_start_time)) / 3600)::integer - 1
    ) as k(hour_index)
    where extract(dow from ((p_now at time zone t.timezone)::date + g.n))::integer = t.day_of_week
  ), ins as (
    insert into public.availability_slots (tutor_id, start_utc, end_utc)
    select distinct on (c.tutor_id, c.start_utc)
      c.tutor_id,
      c.start_utc,
      c.end_utc
    from candidates c
    where c.start_utc > p_now
      and c.start_utc < p_now + interval '14 days'
      and c.end_utc > c.start_utc
      and not exists (
        select 1
        from public.availability_slots s
        where s.tutor_id = c.tutor_id
          and s.is_booked
          and tstzrange(s.start_utc, s.end_utc) && tstzrange(c.start_utc, c.end_utc)
      )
    order by c.tutor_id, c.start_utc, c.end_utc
    on conflict (tutor_id, start_utc) do nothing
    returning 1
  )
  select count(*)::integer into inserted from ins;
  return inserted;
end;
$$;
