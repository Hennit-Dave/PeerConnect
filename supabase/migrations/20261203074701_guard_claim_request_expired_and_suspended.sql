-- PRD §3, §6. Implements L-12, L-14, N-05, N-07, R-01, DB-11, DB-12 (Dave's decisions 2A-2 and 2A-3, 2026-12-03).
-- Rejects claiming requests past expires_at ('expired') or owned by a suspended requester ('not_found').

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
  if v_requester is null or not public.is_profile_active(v_requester) then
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
