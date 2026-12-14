import { isUuid } from '@/lib/text/is-uuid';

import { NOTIFICATION_COPY } from './constants';

export type NotificationType = keyof typeof NOTIFICATION_COPY;

export type NotificationRow = {
  id: string;
  type: string;
  payload: unknown;
  read_at: string | null;
  created_at: string;
};

export type NotificationItem = {
  id: string;
  /** Null for a type this version does not know. */
  type: NotificationType | null;
  /** An internal path, or null when the row cannot be opened. */
  href: string | null;
  createdAt: string;
  isRead: boolean;
};

function isNotificationType(value: string): value is NotificationType {
  return Object.hasOwn(NOTIFICATION_COPY, value);
}

/** One id from the payload, only if it is a plain uuid. Nothing else in it is read (DB-17). */
function payloadId(payload: unknown, key: 'request_id' | 'booking_id'): string | null {
  if (typeof payload !== 'object' || payload === null || !Object.hasOwn(payload, key)) return null;
  const value: unknown = Reflect.get(payload, key);
  return typeof value === 'string' && isUuid(value) ? value.toLowerCase() : null;
}

/** Where a notification leads. A chat lives on `/chat`, not on the session's own page. */
export function notificationHref(type: NotificationType, payload: unknown): string | null {
  if (type === 'matching_request') {
    const requestId = payloadId(payload, 'request_id');
    return requestId ? `/requests/${requestId}` : null;
  }
  const bookingId = payloadId(payload, 'booking_id');
  if (!bookingId) return null;
  return type === 'new_message' ? `/chat?booking=${bookingId}` : `/bookings/${bookingId}`;
}

/** A row that cannot be understood still gives an item, so it never breaks the list (C-10). */
export function parseNotificationRow(row: NotificationRow): NotificationItem {
  const type = isNotificationType(row.type) ? row.type : null;
  const href = type ? notificationHref(type, row.payload) : null;
  return {
    id: row.id,
    type: href ? type : null,
    href,
    createdAt: row.created_at,
    isRead: row.read_at !== null,
  };
}
