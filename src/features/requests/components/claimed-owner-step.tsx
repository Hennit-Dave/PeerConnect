import { ButtonLink } from '@/components/ui/button-link';
import { CLOSED_BOOKING_MESSAGES } from '@/features/bookings/constants';
import { formatLocalSession, getBrowserTimeZone } from '@/lib/time/format';

import type { RequestViewerBooking } from '../queries';

type ClaimedOwnerStepProps = {
  requestId: string;
  booking: RequestViewerBooking | null;
};

/** What the requester of a claimed request can do next, decided by its booking (R-01). */
export function ClaimedOwnerStep({ requestId, booking }: ClaimedOwnerStepProps) {
  if (!booking) {
    return (
      <p className="text-sm text-on-surface">
        A tutor has claimed this request. Choosing a time comes next.
      </p>
    );
  }
  if (booking.status !== 'confirmed') {
    return <p className="text-sm text-on-surface">{CLOSED_BOOKING_MESSAGES[booking.status]}</p>;
  }
  if (booking.scheduledStartUtc && booking.scheduledEndUtc) {
    const timeZone = getBrowserTimeZone();
    return (
      <p className="text-sm text-on-surface">
        Session: {formatLocalSession(booking.scheduledStartUtc, booking.scheduledEndUtc, timeZone)}{' '}
        ({timeZone})
      </p>
    );
  }

  return (
    <>
      <p className="text-sm text-on-surface">A tutor has claimed this request. Pick a time next.</p>
      <ButtonLink href={`/requests/${requestId}/book`} className="w-full text-sm">
        Pick a time
      </ButtonLink>
    </>
  );
}
