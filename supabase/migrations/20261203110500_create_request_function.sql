-- PRD §3, §4. Implements N-01, N-05, N-13, N-21, L-12, L-14 (Dave approved create_request on 2026-12-03).
-- Creates requests and request_subjects in one transaction, triggers matching notifications,
-- and revokes direct client INSERT on requests and request_subjects.

create or replace function public.create_request(
  description text,
  preferred_times jsonb,
  subject_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  c_desc_min constant integer := 10;
  c_desc_max constant integer := 500;
  c_subjects_min constant integer := 1;
  c_subjects_max constant integer := 5;
  c_times_max constant integer := 3;

  caller uuid := private.require_eligible_user();
  v_desc text;
  v_subject_ids uuid[];
  v_found_subjects integer;
  v_normalized_times jsonb := '[]'::jsonb;
  v_item jsonb;
  v_start timestamptz;
  v_end timestamptz;
  v_request_id uuid;
begin
  v_desc := regexp_replace(coalesce(create_request.description, ''), '^\s+|\s+$', '', 'g');
  if char_length(v_desc) < c_desc_min or char_length(v_desc) > c_desc_max then
    raise exception 'invalid_description';
  end if;

  if create_request.subject_ids is null then
    raise exception 'no_subjects';
  end if;
  if exists (select 1 from unnest(create_request.subject_ids) as s(id) where s.id is null) then
    raise exception 'invalid_subject';
  end if;

  select coalesce(array_agg(distinct s.id), '{}'::uuid[])
    into v_subject_ids
  from unnest(create_request.subject_ids) as s(id);

  if coalesce(array_length(v_subject_ids, 1), 0) < c_subjects_min then
    raise exception 'no_subjects';
  end if;
  if array_length(v_subject_ids, 1) > c_subjects_max then
    raise exception 'invalid_subject';
  end if;

  select count(*) into v_found_subjects
  from public.subjects s
  where s.id = any(v_subject_ids);
  if v_found_subjects <> array_length(v_subject_ids, 1) then
    raise exception 'invalid_subject';
  end if;

  if create_request.preferred_times is null
     or jsonb_typeof(create_request.preferred_times) <> 'array'
     or jsonb_array_length(create_request.preferred_times) > c_times_max then
    raise exception 'invalid_times';
  end if;

  for v_item in
    select elem from jsonb_array_elements(create_request.preferred_times) as elem
  loop
    if jsonb_typeof(v_item) <> 'object'
       or (select count(*) from jsonb_object_keys(v_item)) <> 2
       or not (v_item ? 'start_utc' and v_item ? 'end_utc')
       or jsonb_typeof(v_item->'start_utc') <> 'string'
       or jsonb_typeof(v_item->'end_utc') <> 'string' then
      raise exception 'invalid_times';
    end if;

    begin
      v_start := (v_item->>'start_utc')::timestamptz;
      v_end := (v_item->>'end_utc')::timestamptz;
    exception
      when invalid_text_representation
        or invalid_datetime_format
        or datetime_field_overflow then
        raise exception 'invalid_times';
    end;

    if v_start is null or v_end is null or v_start <= now() or v_end <= v_start then
      raise exception 'invalid_times';
    end if;

    v_normalized_times := v_normalized_times || jsonb_build_array(
      jsonb_build_object(
        'start_utc', to_char(v_start at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
        'end_utc', to_char(v_end at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
      )
    );
  end loop;

  -- Existing BEFORE INSERT trigger enforces the 5-open-request cap ('request_cap_reached')
  -- and server-computed expires_at (created_at + 7 days).
  insert into public.requests (requester_id, description, preferred_times)
  values (caller, v_desc, v_normalized_times)
  returning id into v_request_id;

  insert into public.request_subjects (request_id, subject_id)
  select v_request_id, s_id
  from unnest(v_subject_ids) as s_id;

  perform private.notify_matching_tutors(v_request_id);

  return v_request_id;
end;
$$;

revoke execute on function public.create_request(text, jsonb, uuid[]) from public, anon;
grant execute on function public.create_request(text, jsonb, uuid[]) to authenticated;

-- create_request is now the only way a client can create a request or attach subjects.
revoke insert on public.requests from authenticated;
revoke insert on public.request_subjects from authenticated;
