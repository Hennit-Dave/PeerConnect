import type { ReactNode } from 'react';
import CalendarPlus from 'lucide-react/icons/calendar-plus';

import { ButtonLink } from '@/components/ui/button-link';
import { StatusBadge } from '@/components/ui/status-badge';
import { TextLink } from '@/components/ui/text-link';
import { JoinCallControl } from '@/features/call/components/join-call-control';
import { displayName } from '@/features/profile/display-name';
import { BookingRating } from '@/features/ratings/components/booking-rating';

import type { ParticipantBooking } from '../queries';
import { BookingRequestSummary } from './booking-request-summary';
import { BookingSchedule } from './booking-schedule';

type BookingCardProps = {
  booking: ParticipantBooking;
  viewerId: string;
  /** Reschedule and cancel controls, when the session still allows them. */
  actions?: ReactNode;
};

export function BookingCard({ booking, viewerId, actions }: BookingCardProps) {
  const other = booking.requester.id === viewerId ? booking.tutor : booking.requester;
  // R-01: only the requester picks the time, and only while none is set.
  const canPickTime =
    booking.status === 'confirmed' &&
    booking.requester.id === viewerId &&
    booking.scheduledStartUtc === null;
  // PRD §9: only a confirmed session with a time can have a call. The server opens it.
  const canHaveCall = booking.status === 'confirmed' && booking.scheduledStartUtc !== null;

  return (
    <section
      aria-label="Session details"
      className="flex flex-col gap-5 rounded-card border border-outline-variant bg-surface-container-lowest p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-col items-start gap-2">
        <StatusBadge status={booking.status} />
        <p className="flex flex-wrap items-center gap-x-1.5 text-base text-on-surface">
          With
          <TextLink href={`/profile/${other.id}`} className="break-all">
            {displayName(other.fullName)}
          </TextLink>
        </p>
      </div>
      <BookingRequestSummary viewerId={viewerId} requestId={booking.requestId} />
      <div className="flex flex-col gap-3 border-t border-outline-variant pt-4">
        <h2 className="text-sm font-semibold text-on-surface">Session time</h2>
        <BookingSchedule booking={booking} viewerId={viewerId} />
        {canHaveCall ? <JoinCallControl viewerId={viewerId} bookingId={booking.id} /> : null}
      </div>
      {/* PRD §11: only a completed session can be rated. The database decides (N-14). */}
      {booking.status === 'completed' ? (
        <BookingRating
          viewerId={viewerId}
          bookingId={booking.id}
          other={{ id: other.id, name: displayName(other.fullName) }}
        />
      ) : null}
      {canPickTime || actions ? (
        // Wraps onto two lines on a narrow phone; the cancel question takes the full width.
        <div className="flex flex-wrap items-start gap-3">
          {canPickTime ? (
            <ButtonLink href={`/requests/${booking.requestId}/book`} className="text-sm">
              <CalendarPlus aria-hidden="true" className="size-5 shrink-0" />
              Pick a time
            </ButtonLink>
          ) : null}
          {actions}
        </div>
      ) : null}
    </section>
  );
}
