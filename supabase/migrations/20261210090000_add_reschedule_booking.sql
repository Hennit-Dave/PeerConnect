-- PRD §13. Implements N-16, R-09, N-09, N-11, N-19; DB-11, DB-12, DB-17.
-- reschedule_booking moves a scheduled booking to another open slot of the same tutor, in one
-- transaction. is_reschedule_window_open lets /bookings/[id] hide the button on the server's
-- clock, never the browser's (CS-04). Both read the R-09 cut-off from one helper.

-- The one place the R-09 cut-off lives, so the function and the screen never disagree.
create or replace function private.is_before_reschedule_cutoff(p_start_utc timestamptz)
returns boolean
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
  select p_start_utc is not null and now() <= p_start_utc - interval '1 hour';
$$;

-- Called only from the security definer functions below, which run as their owner.
revoke execute on function private.is_before_reschedule_cutoff(timestamptz)
  from public, anon, authenticated;

create or replace function public.reschedule_booking(booking_id uuid, new_slot_id uuid)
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
  v_sched_start timestamptz;
  v_sched_end timestamptz;
  v_count integer;
  v_start timestamptz;
  v_end timestamptz;
  v_other uuid;
begin
  -- The row lock serializes two reschedules of one booking, so the count cannot be raced.
  select b.requester_id, b.tutor_id, b.status, b.scheduled_start_utc, b.scheduled_end_utc,
         b.reschedule_count
    into v_requester, v_tutor, v_status, v_sched_start, v_sched_end, v_count
  from public.bookings b
  where b.id = reschedule_booking.booking_id
  for update;

  -- Same code for a missing booking and someone else's (N-11, SEC-03).
  if v_requester is null or caller not in (v_requester, v_tutor) then
    raise exception 'not_allowed';
  end if;
  -- R-09: a booking still waiting for a time uses book_slot, not reschedule.
  if v_status <> 'confirmed' or v_sched_start is null or v_sched_end is null then
    raise exception 'wrong_state';
  end if;
  -- The book_slot rule: a block either way, or an inactive participant, gets one code.
  if private.has_block_between(v_requester, v_tutor)
     or not private.is_profile_active(v_requester)
     or not private.is_profile_active(v_tutor) then
    raise exception 'not_allowed';
  end if;
  if v_count >= 2 then
    raise exception 'reschedule_limit';
  end if;
  if not private.is_before_reschedule_cutoff(v_sched_start) then
    raise exception 'too_late';
  end if;

  -- N-09: one atomic statement. The current slot is booked, so it can never match; the last
  -- line also refuses it if the two ever drift apart.
  update public.availability_slots s
     set is_booked = true
   where s.id = reschedule_booking.new_slot_id
     and s.tutor_id = v_tutor
     and s.is_booked = false
     and s.start_utc > now()
     and not (s.start_utc = v_sched_start and s.end_utc = v_sched_end)
  returning s.start_utc, s.end_utc into v_start, v_end;
  if v_start is null then
    raise exception 'slot_unavailable';
  end if;

  -- Bookings hold no slot id (L-10), so the old slot is found the way cancel_booking finds it.
  update public.availability_slots s
     set is_booked = false
   where s.tutor_id = v_tutor
     and s.start_utc = v_sched_start
     and s.end_utc = v_sched_end
     and s.is_booked = true;

  -- daily_room_url is left as it is.
  update public.bookings b
     set scheduled_start_utc = v_start,
         scheduled_end_utc = v_end,
         reschedule_count = b.reschedule_count + 1
   where b.id = reschedule_booking.booking_id;

  -- PRD §13: the other party is told in the app only (N-19). Ids only (DB-17).
  v_other := case when caller = v_requester then v_tutor else v_requester end;
  insert into public.notifications (user_id, type, payload)
  values (v_other, 'booking_rescheduled',
          jsonb_build_object('booking_id', reschedule_booking.booking_id));
end;
$$;

revoke execute on function public.reschedule_booking(uuid, uuid) from public, anon;
grant execute on function public.reschedule_booking(uuid, uuid) to authenticated;

-- True while the R-09 cut-off has not passed. Display only: reschedule_booking has the last word.
create or replace function public.is_reschedule_window_open(p_booking_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := private.require_eligible_user();
  v_start timestamptz;
begin
  select b.scheduled_start_utc into v_start
  from public.bookings b
  where b.id = p_booking_id and caller in (b.requester_id, b.tutor_id);
  -- Same code for a missing booking and someone else's, as in get_booking_zones.
  if not found then
    raise exception 'not_allowed';
  end if;

  return private.is_before_reschedule_cutoff(v_start);
end;
$$;

revoke execute on function public.is_reschedule_window_open(uuid) from public, anon;
grant execute on function public.is_reschedule_window_open(uuid) to authenticated;
