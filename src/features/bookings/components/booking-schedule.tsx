import { ButtonLink } from '@/components/ui/button-link';

import { CLOSED_BOOKING_MESSAGES } from '../constants';
import type { ParticipantBooking } from '../queries';
import { SessionTimes } from './session-times';

type BookingScheduleProps = {
  booking: ParticipantBooking;
  viewerId: string;
};

/** When the session is, or why there is no time to show (R-01). */
export function BookingSchedule({ booking, viewerId }: BookingScheduleProps) {
  if (booking.status !== 'confirmed') {
    return <p className="text-base text-on-surface">{CLOSED_BOOKING_MESSAGES[booking.status]}</p>;
  }

  const { scheduledStartUtc, scheduledEndUtc } = booking;
  if (scheduledStartUtc && scheduledEndUtc) {
    return (
      <>
        <SessionTimes
          booking={booking}
          viewerId={viewerId}
          startUtc={scheduledStartUtc}
          endUtc={scheduledEndUtc}
        />
        {booking.hasStarted ? (
          <p className="text-sm text-on-surface-variant">
            This session has started, so it can no longer be cancelled.
          </p>
        ) : null}
      </>
    );
  }

  if (booking.requester.id !== viewerId) {
    return <p className="text-base text-on-surface">The requester has not picked a time yet.</p>;
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-base text-on-surface">No time is set yet.</p>
      <ButtonLink href={`/requests/${booking.requestId}/book`} className="text-sm">
        Pick a time
      </ButtonLink>
    </div>
  );
}
