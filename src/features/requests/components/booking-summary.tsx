import type { ReactNode } from 'react';

import { bookingSummaryLine } from '@/features/bookings/booking-summary-line';
import { getBrowserTimeZone } from '@/lib/time/format';

import type { RequestViewerBooking } from '../queries';

type BookingSummaryProps = {
  booking: RequestViewerBooking | null;
  /** Shown while there is no session time yet and the booking is still open. */
  waiting: ReactNode;
};

/** What a participant of a claimed request reads about its booking. */
export function BookingSummary({ booking, waiting }: BookingSummaryProps) {
  const line = booking ? bookingSummaryLine(booking, getBrowserTimeZone()) : null;
  if (line === null) return waiting;

  return <p className="text-sm text-on-surface">{line}</p>;
}
