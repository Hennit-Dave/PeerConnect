import { formatLocalSession } from '@/lib/time/format';
import { formatTimeZoneName } from '@/lib/time/zone-name';
import type { Enums } from '@/types/database.types';

import { CLOSED_BOOKING_MESSAGES } from './constants';

export type BookingTimes = {
  status: Enums<'booking_status'>;
  scheduledStartUtc: string | null;
  scheduledEndUtc: string | null;
};

/** The one line either participant reads about a booking, or null while it waits for a time (R-01). */
export function bookingSummaryLine(
  booking: BookingTimes,
  timeZone: string,
  locale?: string,
): string | null {
  if (booking.status !== 'confirmed') return CLOSED_BOOKING_MESSAGES[booking.status];
  if (!booking.scheduledStartUtc || !booking.scheduledEndUtc) return null;

  const session = formatLocalSession(
    booking.scheduledStartUtc,
    booking.scheduledEndUtc,
    timeZone,
    locale,
  );
  const zoneName = formatTimeZoneName(timeZone, locale, booking.scheduledStartUtc);
  return `Session: ${session} (${zoneName})`;
}
