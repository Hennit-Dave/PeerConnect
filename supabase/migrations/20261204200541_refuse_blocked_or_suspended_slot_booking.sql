-- PRD §7, §12. Implements N-05, N-08, N-09, R-01; DB-02, DB-04, DB-11, DB-12.
-- A block or a suspension can arrive after a claim. From then on the requester can neither
-- read the tutor's open slots nor book one.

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
end;
$$;

drop policy availability_slots_select_booking_requester on public.availability_slots;

-- DB-07: a requester on a confirmed booking can read unbooked slots of that booking's tutor,
-- unless the tutor is suspended or either of the two has blocked the other.
create policy availability_slots_select_booking_requester on public.availability_slots
  for select to authenticated
  using (
    private.is_active_user()
    and not is_booked
    and private.is_profile_active(tutor_id)
    and not private.has_block_between((select auth.uid()), tutor_id)
    and exists (
      select 1 from public.bookings b
      where b.tutor_id = availability_slots.tutor_id
        and b.requester_id = (select auth.uid())
        and b.status = 'confirmed'
    )
  );
