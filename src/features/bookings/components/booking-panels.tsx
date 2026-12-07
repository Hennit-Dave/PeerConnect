'use client';

import { useEffect, useRef } from 'react';

import { ButtonLink } from '@/components/ui/button-link';

import { CLOSED_BOOKING_MESSAGES } from '../constants';
import { BookingLayout } from './booking-layout';

type ClosedBookingPanelProps = {
  requestId: string;
  status: keyof typeof CLOSED_BOOKING_MESSAGES;
  /** True when the viewer's own action brought them here, so focus follows the change. */
  shouldFocusHeading: boolean;
};

export function ClosedBookingPanel({
  requestId,
  status,
  shouldFocusHeading,
}: ClosedBookingPanelProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (shouldFocusHeading) headingRef.current?.focus();
  }, [shouldFocusHeading]);

  return (
    <BookingLayout title="Booking closed" headingRef={headingRef}>
      <div className="flex flex-col items-start gap-3 rounded-card border border-outline-variant bg-surface-container-lowest p-5 shadow-card">
        <p className="text-base text-on-surface">{CLOSED_BOOKING_MESSAGES[status]}</p>
        <ButtonLink href={`/requests/${requestId}`} variant="outline" className="text-sm">
          Back to your request
        </ButtonLink>
      </div>
    </BookingLayout>
  );
}
