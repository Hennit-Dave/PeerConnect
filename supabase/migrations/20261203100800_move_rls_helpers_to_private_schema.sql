-- PRD §5, §6, §12. Implements N-05, N-08, L-12, DB-12.
-- Moves internal SECURITY DEFINER helpers out of the PostgREST-exposed `public` schema into
-- `private` (not listed in supabase/config.jsonc api.schemas), so signed-in clients cannot call
-- them via RPC to probe block or suspension status.
-- Note: is_active_user() and is_eligible_user() only inspect auth.uid(), but moving all five
-- internal helpers keeps `public` restricted to the four intended client RPCs
-- (claim_request, book_slot, cancel_booking, get_own_eligibility).
-- Postgres updates existing RLS policy OID references automatically on ALTER FUNCTION ... SET SCHEMA.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter function public.is_active_user() set schema private;
alter function public.is_eligible_user() set schema private;
alter function public.has_block_between(uuid, uuid) set schema private;
alter function public.is_profile_active(uuid) set schema private;
alter function public.require_eligible_user() set schema private;

revoke execute on function private.is_active_user() from public, anon;
revoke execute on function private.is_eligible_user() from public, anon;
revoke execute on function private.has_block_between(uuid, uuid) from public, anon;
revoke execute on function private.is_profile_active(uuid) from public, anon;
revoke execute on function private.require_eligible_user() from public, anon;

grant execute on function private.is_active_user() to authenticated;
grant execute on function private.is_eligible_user() to authenticated;
grant execute on function private.has_block_between(uuid, uuid) to authenticated;
grant execute on function private.is_profile_active(uuid) to authenticated;
grant execute on function private.require_eligible_user() to authenticated;

create or replace function public.claim_request(request_id uuid, tutor_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := private.require_eligible_user();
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
  if v_requester is null or not private.is_profile_active(v_requester) then
    raise exception 'not_found';
  end if;
  if v_requester = caller then
    raise exception 'own_request';
  end if;
  if private.has_block_between(caller, v_requester) then
    raise exception 'blocked';
  end if;

  update public.requests r
     set status = 'claimed'
   where r.id = claim_request.request_id
     and r.status = 'open'
     and r.expires_at > now()
  returning r.id into v_claimed;
  if v_claimed is null then
    if exists (
      select 1 from public.requests r
      where r.id = claim_request.request_id
        and r.status = 'open'
        and r.expires_at <= now()
    ) then
      raise exception 'expired';
    end if;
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

create or replace function public.cancel_booking(booking_id uuid)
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
