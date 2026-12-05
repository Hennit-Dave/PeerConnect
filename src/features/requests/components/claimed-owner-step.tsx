import { ButtonLink } from '@/components/ui/button-link';

import type { RequestViewerBooking } from '../queries';

import { BookingSummary } from './booking-summary';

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

  return (
    <BookingSummary
      booking={booking}
      waiting={
        <>
          <p className="text-sm text-on-surface">
            A tutor has claimed this request. Pick a time next.
          </p>
          <ButtonLink href={`/requests/${requestId}/book`} className="w-full text-sm">
            Pick a time
          </ButtonLink>
        </>
      }
    />
  );
}
