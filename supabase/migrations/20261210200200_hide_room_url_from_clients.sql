-- PRD §9. Implements N-15, N-11, DB-02.
--
-- Why: bookings had a table-level select grant, so a participant could read daily_room_url at
-- any time and join the call before the server opens it. The grant is now column by column and
-- leaves the room URL out. The URL reaches a participant only through get_call_access, and only
-- once the database clock says the call is open.
--
-- Row-level security is unchanged: participants still read only their own bookings.

revoke select on public.bookings from authenticated;

grant select (
  id,
  request_id,
  tutor_id,
  requester_id,
  scheduled_start_utc,
  scheduled_end_utc,
  status,
  reschedule_count,
  created_at
) on public.bookings to authenticated;
