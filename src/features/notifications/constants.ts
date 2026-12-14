/** PRD §15. One page of the list, and the rest behind "Load more" (CS-S14). */
export const NOTIFICATION_PAGE_SIZE = 20;
/** The count and an open list are read again this often. There is no Realtime on this table (N-06). */
export const NOTIFICATION_REFRESH_MS = 60_000;
/** Above this the badge says "9+". The spoken name always has the exact number. */
export const UNREAD_BADGE_MAX = 9;

/** Every type the database allows (DB-17), with its one line. By type only: payloads hold ids. */
export const NOTIFICATION_COPY = {
  matching_request: 'A new request matches your subjects',
  request_claimed: 'A tutor claimed your request',
  booking_scheduled: 'A time was picked for your session',
  booking_rescheduled: 'A session was moved to a new time',
  booking_cancelled: 'A session was cancelled',
  new_message: 'You have a new message',
  rating_received: 'You received a rating',
} as const;

/** Shown without a link when the type or its id cannot be read. */
export const NOTIFICATION_FALLBACK_COPY = 'Notification';

export const NOTIFICATIONS_EMPTY_COPY =
  'No notifications yet. News about your requests and sessions shows up here.';
export const NOTIFICATIONS_LOAD_ERROR =
  'Could not load your notifications. Check your connection and try again.';
export const NOTIFICATIONS_MORE_ERROR = 'Could not load older notifications. Please try again.';
export const NOTIFICATIONS_REFRESH_ERROR =
  'Could not check for new notifications. This is what was loaded earlier.';
