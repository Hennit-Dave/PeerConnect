import { StatusBadge } from '@/components/ui/status-badge';
import { TextLink } from '@/components/ui/text-link';
import { displayName } from '@/features/profile/display-name';

import type { ParticipantBooking } from '../queries';
import { BookingRequestSummary } from './booking-request-summary';
import { BookingSchedule } from './booking-schedule';

type BookingCardProps = {
  booking: ParticipantBooking;
  viewerId: string;
};

export function BookingCard({ booking, viewerId }: BookingCardProps) {
  const other = booking.requester.id === viewerId ? booking.tutor : booking.requester;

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
      </div>
    </section>
  );
}
