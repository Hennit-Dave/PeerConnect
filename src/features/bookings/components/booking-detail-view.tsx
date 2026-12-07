'use client';

import { useEffect, useRef } from 'react';

import { ButtonLink } from '@/components/ui/button-link';
import { ErrorState } from '@/components/ui/error-state';
import { ChatPanel } from '@/features/chat/components/chat-panel';
import { displayName } from '@/features/profile/display-name';
import { useRecordTimeZone } from '@/features/profile/hooks/use-record-time-zone';
import { RequestUnavailable } from '@/features/requests/components/request-unavailable';

import { SESSION_BOOKED_NOTICE, SESSION_CANCELLED_NOTICE } from '../constants';
import { useBooking } from '../hooks/use-booking';
import { useCancelBooking } from '../hooks/use-cancel-booking';
import type { ParticipantBooking } from '../queries';
import { BookingCard } from './booking-card';
import { BookingLayout } from './booking-layout';
import { CancelBookingControl } from './cancel-booking-control';

type BookingDetailViewProps = {
  bookingId: string;
  viewerId: string;
  /** Set when the slot picker sent the viewer here. */
  hasJustBooked: boolean;
};

function pickNotice(hasCancelled: boolean, hasArrivedFromBooking: boolean): string {
  if (hasCancelled) return SESSION_CANCELLED_NOTICE;
  return hasArrivedFromBooking ? SESSION_BOOKED_NOTICE : '';
}

export function BookingDetailView({ bookingId, viewerId, hasJustBooked }: BookingDetailViewProps) {
  useRecordTimeZone(viewerId);
  const bookingQuery = useBooking(viewerId, bookingId);
  const cancelBooking = useCancelBooking(viewerId, bookingId);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const alertRef = useRef<HTMLParagraphElement>(null);
  const isSubmittingRef = useRef(false);

  const booking = bookingQuery.data;
  const isRequester = booking?.requester.id === viewerId;
  const hasArrivedFromBooking =
    hasJustBooked && booking?.status === 'confirmed' && booking.scheduledStartUtc !== null;
  const notice = pickNotice(cancelBooking.isSuccess, hasArrivedFromBooking);

  useEffect(() => {
    if (hasArrivedFromBooking) headingRef.current?.focus();
  }, [hasArrivedFromBooking]);
  useEffect(() => {
    if (cancelBooking.isSuccess) headingRef.current?.focus();
  }, [cancelBooking.isSuccess]);
  // A refusal can remove the pressed button, so focus moves to the reason.
  useEffect(() => {
    if (cancelBooking.error) alertRef.current?.focus();
  }, [cancelBooking.error]);

  function cancel(target: ParticipantBooking) {
    // The ref closes the gap before the pending state renders (CS-05).
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    cancelBooking.mutate(target, {
      onSettled: () => {
        isSubmittingRef.current = false;
      },
    });
  }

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
      <>
        {cancelBooking.error ? (
          <p
            ref={alertRef}
            tabIndex={-1}
            role="alert"
            className="rounded-card bg-error-container p-4 text-error-on-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {cancelBooking.error.message}
          </p>
        ) : null}
        <BookingCard booking={booking} viewerId={viewerId} />
        {booking.status === 'confirmed' && !booking.hasStarted ? (
          <CancelBookingControl
            isPending={cancelBooking.isPending}
            onConfirm={() => cancel(booking)}
          />
        ) : null}
        {cancelBooking.isSuccess ? (
          <ButtonLink
            href={isRequester ? '/requests/new' : '/requests'}
            className="self-start text-sm"
          >
            {isRequester ? 'Post a new request' : 'Browse open requests'}
          </ButtonLink>
        ) : null}
        <ChatPanel
          bookingId={booking.id}
          bookingStatus={booking.status}
          viewerId={viewerId}
          partnerName={displayName((isRequester ? booking.tutor : booking.requester).fullName)}
        />
      </>
    );
  }

  return (
    <BookingLayout
      title="Your session"
      backToRequestId={booking?.requestId}
      backLabel={isRequester ? 'Back to your request' : 'Back to the request'}
      headingRef={headingRef}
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
