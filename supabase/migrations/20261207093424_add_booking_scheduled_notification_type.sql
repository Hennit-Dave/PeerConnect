-- PRD §15. Implements DB-17, R-05.
-- Adds 'booking_scheduled', approved by Dave on 2026-12-06. The other six values are unchanged.

alter table public.notifications
  drop constraint notifications_type_check,
  add constraint notifications_type_check
    check (
      type in (
        'matching_request',
        'request_claimed',
        'booking_rescheduled',
        'booking_cancelled',
        'new_message',
        'rating_received',
        'booking_scheduled'
      )
    );
