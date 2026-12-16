-- PRD §9. Implements R-10, DB-13; keeps N-11, N-05, SEC-10.
--
-- Why: create-video-room reads a booking and stores its room URL with the service-role client.
-- On the hosted project service_role has no select or update privilege on any table in public
-- (newer Supabase projects no longer grant them by default), so every call failed with 42501 and
-- no booking got a room. The local stack still has the old default grants, which hid this.
--
-- Least that works, column by column. The function selects status, scheduled_start_utc,
-- scheduled_end_utc and daily_room_url, filters on id and daily_room_url, returns id, and updates
-- daily_room_url only. No table-wide grant, no other table, and anon and authenticated are not
-- touched: clients still cannot read daily_room_url (N-11).
--
-- Grants are idempotent: running them again, or on the local stack that already has them,
-- changes nothing.

grant select (
  id,
  status,
  scheduled_start_utc,
  scheduled_end_utc,
  daily_room_url
) on public.bookings to service_role;

grant update (daily_room_url) on public.bookings to service_role;
