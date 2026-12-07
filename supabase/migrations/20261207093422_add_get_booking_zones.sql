-- PRD §7. Implements N-11, N-20, SEC-02, SEC-03; DB-10, DB-12.
-- The only way to read a time zone: the two participants of one booking, for that booking.

create or replace function public.get_booking_zones(p_booking_id uuid)
returns table (user_id uuid, timezone text)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  caller uuid := private.require_eligible_user();
begin
  -- Same code for a missing booking and someone else's, as in cancel_booking.
  if not exists (
    select 1 from public.bookings b
    where b.id = p_booking_id and caller in (b.requester_id, b.tutor_id)
  ) then
    raise exception 'not_allowed';
  end if;

  return query
    select p.id, p.timezone
    from public.bookings b
    join public.profiles p on p.id in (b.requester_id, b.tutor_id)
    where b.id = p_booking_id;
end;
$$;

revoke execute on function public.get_booking_zones(uuid) from public, anon;
grant execute on function public.get_booking_zones(uuid) to authenticated;
