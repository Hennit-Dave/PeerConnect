-- PRD §9. Implements N-15, N-11, N-10, R-06, R-01, DB-11, DB-12, DB-13.
--
-- get_call_access is the read gate for /bookings/[id]/call. It answers in which state the call
-- is, by the database clock, and hands out the room URL only in state 'ready' (N-15). It is a
-- helper N-15 requires, not a new feature. While the room is still missing it asks for it
-- again (DB-13 retry path); the Edge Function is idempotent, so repeats are safe.
--
-- complete_booking is R-06: a participant leaving the call marks the session completed. It is
-- never 'no_show' (N-10), and a second call changes nothing. Chat turns read-only through the
-- existing messages trigger, which refuses inserts on a booking that is not 'confirmed' (N-12).

-- Minutes before the start when the call opens (PRD §9, N-15).
create function private.call_opens_at(p_start_utc timestamptz)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select p_start_utc - interval '10 minutes';
$$;

revoke execute on function private.call_opens_at(timestamptz) from public, anon, authenticated;

create function public.get_call_access(p_booking_id uuid)
returns table (
  state text,
  opens_at timestamptz,
  starts_at timestamptz,
  ends_at timestamptz,
  room_url text
)
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := private.require_eligible_user();
  v_status public.booking_status;
  v_start timestamptz;
  v_end timestamptz;
  v_url text;
  v_state text;
begin
  select b.status, b.scheduled_start_utc, b.scheduled_end_utc, b.daily_room_url
    into v_status, v_start, v_end, v_url
  from public.bookings b
  where b.id = p_booking_id and caller in (b.requester_id, b.tutor_id);
  -- Same code for a missing booking and someone else's, as in get_booking_zones.
  if not found then
    raise exception 'not_allowed';
  end if;

  -- A confirmed booking whose end has passed is over too (R-11 lists it under Past).
  if v_status <> 'confirmed' or (v_end is not null and now() >= v_end) then
    v_state := 'ended';
  elsif v_start is null then
    v_state := 'waiting_for_time';
  elsif now() < private.call_opens_at(v_start) then
    v_state := 'too_early';
  elsif v_url is null then
    v_state := 'preparing';
  else
    v_state := 'ready';
  end if;

  if v_state = 'preparing' then
    begin
      perform private.invoke_edge_function(
        'create-video-room',
        pg_catalog.jsonb_build_object('booking_id', p_booking_id)
      );
    exception
      when others then
        raise warning 'video_room_request_failed';
    end;
  end if;

  return query select
    v_state,
    case when v_start is null then null else private.call_opens_at(v_start) end,
    v_start,
    v_end,
    case when v_state = 'ready' then v_url else null end;
end;
$$;

revoke execute on function public.get_call_access(uuid) from public, anon;
grant execute on function public.get_call_access(uuid) to authenticated;

create function public.complete_booking(booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := private.require_eligible_user();
  v_requester uuid;
  v_tutor uuid;
  v_status public.booking_status;
  v_start timestamptz;
begin
  select b.requester_id, b.tutor_id, b.status, b.scheduled_start_utc
    into v_requester, v_tutor, v_status, v_start
  from public.bookings b
  where b.id = complete_booking.booking_id
  for update;

  if v_requester is null or caller not in (v_requester, v_tutor) then
    raise exception 'not_allowed';
  end if;
  -- R-06: calling it twice is harmless.
  if v_status = 'completed' then
    return;
  end if;
  if v_status <> 'confirmed' or v_start is null or now() < v_start then
    raise exception 'wrong_state';
  end if;

  update public.bookings b
     set status = 'completed'
   where b.id = complete_booking.booking_id
     and b.status = 'confirmed';
end;
$$;

revoke execute on function public.complete_booking(uuid) from public, anon;
grant execute on function public.complete_booking(uuid) to authenticated;
