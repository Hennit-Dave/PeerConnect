-- PRD §7, §15. Implements N-09, N-19, R-01; DB-11, DB-12, DB-17.
-- book_slot now writes one notification for the tutor, in the same transaction.

-- Same signature, so create or replace keeps the existing execute rights.
create or replace function public.book_slot(booking_id uuid, slot_id uuid)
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
  v_start timestamptz;
  v_end timestamptz;
begin
  select b.requester_id, b.tutor_id, b.status, b.scheduled_start_utc, b.scheduled_end_utc
    into v_requester, v_tutor, v_status, v_sched_start, v_sched_end
  from public.bookings b
  where b.id = book_slot.booking_id
  for update;

  if v_requester is null or v_requester <> caller then
    raise exception 'not_allowed';
  end if;
  if v_status <> 'confirmed' or v_sched_start is not null or v_sched_end is not null then
    raise exception 'wrong_state';
  end if;
  -- One code for both reasons, so the caller never learns which one applied.
  if private.has_block_between(v_requester, v_tutor)
     or not private.is_profile_active(v_tutor) then
    raise exception 'not_allowed';
  end if;

  update public.availability_slots s
     set is_booked = true
   where s.id = book_slot.slot_id
     and s.tutor_id = v_tutor
     and s.is_booked = false
     and s.start_utc > now()
  returning s.start_utc, s.end_utc into v_start, v_end;
  if v_start is null then
    raise exception 'slot_unavailable';
  end if;

  update public.bookings b
     set scheduled_start_utc = v_start,
         scheduled_end_utc = v_end
   where b.id = book_slot.booking_id;

  -- PRD §15: the tutor learns the time was booked. Ids only (DB-17), in app only (N-19).
  insert into public.notifications (user_id, type, payload)
  values (v_tutor, 'booking_scheduled', jsonb_build_object('booking_id', book_slot.booking_id));
end;
$$;
