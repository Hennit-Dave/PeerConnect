'use client';

import { useEffect, useRef, type ReactNode } from 'react';

import { ButtonLink } from '@/components/ui/button-link';
import { formatLocalSession, getBrowserTimeZone } from '@/lib/time/format';

import { CLOSED_BOOKING_MESSAGES } from '../constants';
import { BookingLayout } from './booking-layout';

type PanelProps = {
  requestId: string;
  /** True when the viewer's own action brought them here, so focus follows the change. */
  shouldFocusHeading: boolean;
};

type BookedPanelProps = PanelProps & {
  startUtc: string;
  endUtc: string;
};

type ClosedBookingPanelProps = PanelProps & {
  status: keyof typeof CLOSED_BOOKING_MESSAGES;
};

function Panel({
  title,
  requestId,
  shouldFocusHeading,
  children,
}: PanelProps & { title: string; children: ReactNode }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (shouldFocusHeading) headingRef.current?.focus();
  }, [shouldFocusHeading]);

  return (
    <BookingLayout title={title} headingRef={headingRef}>
      <div className="flex flex-col items-start gap-3 rounded-card border border-outline-variant bg-surface-container-lowest p-5 shadow-card">
        {children}
        <ButtonLink href={`/requests/${requestId}`} variant="outline" className="text-sm">
          Back to your request
        </ButtonLink>
      </div>
    </BookingLayout>
  );
}

export function BookedPanel({ startUtc, endUtc, ...panel }: BookedPanelProps) {
  const timeZone = getBrowserTimeZone();

  return (
    <Panel title="Session booked" {...panel}>
      <p className="text-base font-semibold text-on-surface">
        {formatLocalSession(startUtc, endUtc, timeZone)}
      </p>
      <p className="text-sm text-on-surface-variant">Times are shown in {timeZone}.</p>
    </Panel>
  );
}

export function ClosedBookingPanel({ status, ...panel }: ClosedBookingPanelProps) {
  return (
    <Panel title="Booking closed" {...panel}>
      <p className="text-base text-on-surface">{CLOSED_BOOKING_MESSAGES[status]}</p>
    </Panel>
  );
}
