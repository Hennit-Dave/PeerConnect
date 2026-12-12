-- PRD §9. Implements R-10, R-01, DB-13, SEC-09, SEC-07, DB-12.
--
-- Why: the room must not depend on the browser surviving (DB-13). When book_slot writes both
-- times of a confirmed booking that has no room yet, this trigger asks create-video-room for
-- one, with the booking id as the only body field.
--
-- It fires only on the first time-setting (the old start was NULL). A reschedule changes times
-- that were already set, so it never fires here. If the first request was lost, get_call_access
-- asks again while the room is missing; the Edge Function is idempotent.
--
-- A failure to queue the request never rolls back the booking: the error is caught and only one
-- fixed warning, with no arguments, is raised. get_call_access retries while the room is missing.

create function private.request_video_room()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    perform private.invoke_edge_function(
      'create-video-room',
      pg_catalog.jsonb_build_object('booking_id', new.id)
    );
  exception
    when others then
      raise warning 'video_room_request_failed';
  end;
  return null;
end;
$$;

revoke execute on function private.request_video_room() from public, anon, authenticated;

create trigger bookings_request_video_room
  after update of scheduled_start_utc, scheduled_end_utc on public.bookings
  for each row
  when (
    old.scheduled_start_utc is null
    and new.scheduled_start_utc is not null
    and new.scheduled_end_utc is not null
    and new.status = 'confirmed'
    and new.daily_room_url is null
  )
  execute function private.request_video_room();
