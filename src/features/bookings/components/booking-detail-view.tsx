'use client';

import { useEffect, useRef } from 'react';

import { ErrorState } from '@/components/ui/error-state';
import { useRecordTimeZone } from '@/features/profile/hooks/use-record-time-zone';
import { RequestUnavailable } from '@/features/requests/components/request-unavailable';

import { SESSION_BOOKED_NOTICE, SESSION_CANCELLED_NOTICE } from '../constants';
import { useBooking } from '../hooks/use-booking';
import { useCancelBooking } from '../hooks/use-cancel-booking';
import { useRescheduleBooking } from '../hooks/use-reschedule-booking';
import { rescheduledNotice } from '../reschedule-option';
import { BookingDetailBody } from './booking-detail-body';
import { BookingLayout } from './booking-layout';

type BookingDetailViewProps = {
  bookingId: string;
  viewerId: string;
  /** Set when the slot picker sent the viewer here. */
  hasJustBooked: boolean;
  /** Set by the Reschedule action on `/bookings`. Display only: the database decides (R-09). */
  shouldOpenReschedule: boolean;
};

type NoticeFacts = {
  hasCancelled: boolean;
  /** The count read back after this viewer's reschedule, or null when there was none. */
  rescheduledCount: number | null;
  hasArrivedFromBooking: boolean;
};

function pickNotice({ hasCancelled, rescheduledCount, hasArrivedFromBooking }: NoticeFacts) {
  if (hasCancelled) return SESSION_CANCELLED_NOTICE;
  if (rescheduledCount !== null) return rescheduledNotice(rescheduledCount);
  return hasArrivedFromBooking ? SESSION_BOOKED_NOTICE : '';
}

export function BookingDetailView({
  bookingId,
  viewerId,
  hasJustBooked,
  shouldOpenReschedule,
}: BookingDetailViewProps) {
  useRecordTimeZone(viewerId);
  const bookingQuery = useBooking(viewerId, bookingId);
  const cancelBooking = useCancelBooking(viewerId, bookingId);
  const rescheduleBooking = useRescheduleBooking(viewerId, bookingId);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const booking = bookingQuery.data;
  const isRequester = booking?.requester.id === viewerId;
  const hasArrivedFromBooking =
    hasJustBooked && booking?.status === 'confirmed' && booking.scheduledStartUtc !== null;
  const notice = pickNotice({
    hasCancelled: cancelBooking.isSuccess,
    // The hook reads the booking back before it reports success, so the count is the new one.
    rescheduledCount: rescheduleBooking.isSuccess && booking ? booking.rescheduleCount : null,
    hasArrivedFromBooking,
  });

  useEffect(() => {
    if (hasArrivedFromBooking) headingRef.current?.focus();
  }, [hasArrivedFromBooking]);
  useEffect(() => {
    if (cancelBooking.isSuccess || rescheduleBooking.isSuccess) headingRef.current?.focus();
  }, [cancelBooking.isSuccess, rescheduleBooking.isSuccess]);

  function renderBooking() {
    if (bookingQuery.isPending) {
      return (
        <p className="text-sm text-on-surface-variant" aria-busy="true">
          Loading your session…
        </p>
      );
    }
    if (bookingQuery.isError) {
      return (
        <ErrorState
          message={bookingQuery.error.message}
          onRetry={() => {
            void bookingQuery.refetch();
          }}
        />
      );
    }
    // One panel for a missing, foreign or malformed id (SEC-03, N-11).
    if (!booking) return <RequestUnavailable />;

    return (
      <BookingDetailBody
        booking={booking}
        viewerId={viewerId}
        shouldOpenReschedule={shouldOpenReschedule}
        cancelBooking={cancelBooking}
        rescheduleBooking={rescheduleBooking}
      />
    );
  }

  return (
    <BookingLayout
      title="Your session"
      backToRequestId={booking?.requestId}
      backLabel={isRequester ? 'Back to your request' : 'Back to the request'}
      headingRef={headingRef}
      hasSessionsLink
    >
      {/* Always mounted: a live region added together with its text is often not announced. */}
      <p
        role="status"
        className={
          notice ? 'rounded-card bg-success-container p-4 text-success-on-container' : 'sr-only'
        }
      >
        {notice}
      </p>
      {renderBooking()}
    </BookingLayout>
  );
}
