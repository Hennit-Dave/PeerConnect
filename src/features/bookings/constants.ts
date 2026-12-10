/** PRD §7, word for word. */
export const NO_SLOTS_MESSAGE =
  'No slots available in the next 14 days — check back closer to your preferred time';

export const SESSION_BOOKED_NOTICE = 'Session booked.';
export const SESSION_CANCELLED_NOTICE = 'Session cancelled. The request stays as history.';

export const CLOSED_BOOKING_MESSAGES = {
  cancelled: 'This booking was cancelled.',
  completed: 'This session is complete.',
  no_show: 'This session was marked as a no-show.',
} as const;

/** PRD §13. Mirrors the database for display only. `reschedule_booking` has the last word. */
export const MAX_RESCHEDULES = 2;

/** PRD §13: shown in place of the Reschedule button once the limit is reached. */
export const RESCHEDULE_LIMIT_MESSAGE =
  'This session has been moved twice, the most allowed. To change the time again, cancel it and post a new request.';
/** R-09: shown when the button is hidden because the start is less than 1 hour away. */
export const RESCHEDULE_CLOSED_MESSAGE =
  'The time can no longer be changed within 1 hour of the start.';
export const NO_RESCHEDULE_SLOTS_MESSAGE = 'No open times from this tutor right now.';

/** R-11: how many sessions each section of `/bookings` lists. There is no paging. */
export const SESSIONS_UPCOMING_LIMIT = 25;
export const SESSIONS_PAST_LIMIT = 20;

export const SESSIONS_EMPTY_COPY =
  'No sessions yet. When a tutor claims your request, or you claim one, it shows up here.';
export const SESSIONS_UPCOMING_EMPTY_COPY = 'Nothing coming up.';
export const SESSIONS_PAST_EMPTY_COPY = 'No past sessions yet.';
export const SESSIONS_UPCOMING_CAP_COPY = `Showing your next ${SESSIONS_UPCOMING_LIMIT} sessions.`;
export const SESSIONS_PAST_CAP_COPY = `Showing your ${SESSIONS_PAST_LIMIT} most recent past sessions.`;
export const SESSION_WAITING_FOR_TIME_COPY = 'Waiting for a time';
/** A closed session that never had a time, such as one cancelled before a time was picked. */
export const SESSION_NO_TIME_COPY = 'No time was set';
export const SESSION_STUDENT_PICKS_COPY = 'The student picks a time';
export const SESSION_TOO_CLOSE_COPY = 'Too close to the start to reschedule';
