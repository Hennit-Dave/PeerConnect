-- PRD §7. Implements N-05, N-20, N-09, DB-12, DB-16.
-- day_of_week 0 = Sunday, matching extract(dow) and JavaScript getDay() (DB-16).
-- Slot length is 60 minutes (Dave, 2026-12-04). A leftover shorter than 60 minutes is dropped.
-- save_availability rebuilds the caller's own future slots in the same transaction.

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
  with candidates as (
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
    from public.availability_templates t
    cross join generate_series(0, 14) as g(n)
    cross join lateral generate_series(
      0,
      floor(extract(epoch from (t.local_end_time - t.local_start_time)) / 3600)::integer - 1
    ) as k(hour_index)
    where (p_tutor is null or t.tutor_id = p_tutor)
      and extract(dow from ((p_now at time zone t.timezone)::date + g.n))::integer = t.day_of_week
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

revoke execute on function private.materialize_slots(uuid, timestamptz) from public, anon, authenticated;
grant execute on function private.materialize_slots(uuid, timestamptz) to service_role;
grant usage on schema private to service_role;

create or replace function public.materialize_availability_slots()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  return private.materialize_slots(null);
end;
$$;

revoke execute on function public.materialize_availability_slots() from public, anon, authenticated;
grant execute on function public.materialize_availability_slots() to service_role;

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

revoke execute on function public.save_availability(text, jsonb) from public, anon;
grant execute on function public.save_availability(text, jsonb) to authenticated;
