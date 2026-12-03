-- PRD §6, §7. Implements L-14, N-01, N-05, N-07, N-09, R-01, R-02; DB-11, DB-12.

create or replace function public.require_eligible_user()
returns uuid
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := (select auth.uid());
begin
  if caller is null or not exists (
    select 1 from public.profiles p
    where p.id = caller
      and p.is_suspended = false
      and p.age_eligibility_confirmed = true
  ) then
    raise exception 'not_allowed';
  end if;
  return caller;
end;
$$;

revoke execute on function public.require_eligible_user() from public, anon;
grant execute on function public.require_eligible_user() to authenticated;

-- PRD §6, N-07, R-01: atomic claim with suspension, eligibility, self-claim, and block checks.
create or replace function public.claim_request(request_id uuid, tutor_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := public.require_eligible_user();
  v_requester uuid;
  v_claimed uuid;
  v_booking uuid;
begin
  if claim_request.tutor_id is distinct from caller then
    raise exception 'not_allowed';
  end if;

  select r.requester_id into v_requester
  from public.requests r
  where r.id = claim_request.request_id;
  if v_requester is null then
    raise exception 'not_found';
  end if;
  if v_requester = caller then
    raise exception 'own_request';
  end if;
  if public.has_block_between(caller, v_requester) then
    raise exception 'blocked';
  end if;

  update public.requests r
     set status = 'claimed'
   where r.id = claim_request.request_id and r.status = 'open'
  returning r.id into v_claimed;
  if v_claimed is null then
    raise exception 'already_claimed';
  end if;

  insert into public.bookings (request_id, requester_id, tutor_id, status)
  values (claim_request.request_id, v_requester, caller, 'confirmed')
  returning id into v_booking;

  insert into public.notifications (user_id, type, payload)
  values (v_requester, 'request_claimed', jsonb_build_object('booking_id', v_booking));

  return v_booking;
end;
$$;

revoke execute on function public.claim_request(uuid, uuid) from public, anon;
grant execute on function public.claim_request(uuid, uuid) to authenticated;

-- PRD §7, R-01, N-09: atomic slot booking by the booking's requester.
create or replace function public.book_slot(booking_id uuid, slot_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := public.require_eligible_user();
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

revoke execute on function public.book_slot(uuid, uuid) from public, anon;
grant execute on function public.book_slot(uuid, uuid) to authenticated;

-- R-02: either participant cancels a confirmed booking before start (or while unscheduled).
create or replace function public.cancel_booking(booking_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := public.require_eligible_user();
  v_requester uuid;
  v_tutor uuid;
  v_status public.booking_status;
  v_sched_start timestamptz;
  v_sched_end timestamptz;
  v_other uuid;
begin
  select b.requester_id, b.tutor_id, b.status, b.scheduled_start_utc, b.scheduled_end_utc
    into v_requester, v_tutor, v_status, v_sched_start, v_sched_end
  from public.bookings b
  where b.id = cancel_booking.booking_id
  for update;

  if v_requester is null or caller not in (v_requester, v_tutor) then
    raise exception 'not_allowed';
  end if;
  if v_status <> 'confirmed' or (v_sched_start is not null and now() >= v_sched_start) then
    raise exception 'wrong_state';
  end if;

  update public.bookings b
     set status = 'cancelled'
   where b.id = cancel_booking.booking_id;

  if v_sched_start is not null then
    update public.availability_slots s
       set is_booked = false
     where s.tutor_id = v_tutor
       and s.start_utc = v_sched_start
       and s.end_utc = v_sched_end
       and s.is_booked = true;
  end if;

  v_other := case when caller = v_requester then v_tutor else v_requester end;
  insert into public.notifications (user_id, type, payload)
  values (v_other, 'booking_cancelled', jsonb_build_object('booking_id', cancel_booking.booking_id));
end;
$$;

revoke execute on function public.cancel_booking(uuid) from public, anon;
grant execute on function public.cancel_booking(uuid) to authenticated;
