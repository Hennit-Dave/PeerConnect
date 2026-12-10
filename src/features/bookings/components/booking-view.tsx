'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { ErrorState } from '@/components/ui/error-state';
import { useRecordTimeZone } from '@/features/profile/hooks/use-record-time-zone';
import { RequestUnavailable } from '@/features/requests/components/request-unavailable';
import { useRequestDetail } from '@/features/requests/hooks/use-request-detail';

import { NO_SLOTS_MESSAGE } from '../constants';
import { useBookSlot } from '../hooks/use-book-slot';
import { useBookingForRequest } from '../hooks/use-booking-for-request';
import { BookingLayout } from './booking-layout';
import { ClosedBookingPanel } from './booking-panels';
import { SlotPicker } from './slot-picker';

type BookingViewProps = {
  requestId: string;
  viewerId: string;
};

const PICKER_TITLE = 'Pick a time';
const BOOK_COPY = {
  confirm: (chosenSession: string) => `Book ${chosenSession}`,
  action: 'Book this time',
  pendingAction: 'Booking…',
};

export function BookingView({ requestId, viewerId }: BookingViewProps) {
  const bookingQuery = useBookingForRequest(viewerId, requestId);
  const bookSlot = useBookSlot(viewerId, requestId);
  // Only decorates matching times, so the picker works without it.
  const requestQuery = useRequestDetail(viewerId, requestId);
  const router = useRouter();
  useRecordTimeZone(viewerId);

  const found = bookingQuery.data;
  const isScheduled = found?.status === 'confirmed' && found.scheduledStartUtc !== null;
  // The booking reads back as scheduled before the mutation settles, so wait for it.
  const scheduledBookingId = isScheduled && !bookSlot.isPending ? found.id : null;
  const wasBookedHere = bookSlot.isSuccess;

  useEffect(() => {
    if (!scheduledBookingId) return;
    router.replace(`/bookings/${scheduledBookingId}${wasBookedHere ? '?booked=1' : ''}`);
  }, [router, scheduledBookingId, wasBookedHere]);

  if (bookingQuery.isPending) {
    return (
      <BookingLayout title={PICKER_TITLE} backToRequestId={requestId}>
        <p className="text-sm text-on-surface-variant" aria-busy="true">
          Loading your booking…
        </p>
      </BookingLayout>
    );
  }

  if (bookingQuery.isError) {
    return (
      <BookingLayout title={PICKER_TITLE} backToRequestId={requestId}>
        <ErrorState
          message={bookingQuery.error.message}
          onRetry={() => {
            void bookingQuery.refetch();
          }}
        />
      </BookingLayout>
    );
  }

  const booking = bookingQuery.data;
  if (!booking) {
    return (
      <BookingLayout title={PICKER_TITLE}>
        <RequestUnavailable />
      </BookingLayout>
    );
  }

  if (booking.status !== 'confirmed') {
    return (
      <ClosedBookingPanel
        status={booking.status}
        requestId={requestId}
        shouldFocusHeading={bookSlot.error?.kind === 'booking_changed'}
      />
    );
  }
  if (isScheduled) {
    return (
      <BookingLayout title={PICKER_TITLE}>
        <p className="text-sm text-on-surface-variant" aria-busy="true">
          Opening your session…
        </p>
      </BookingLayout>
    );
  }

  return (
    <BookingLayout title={PICKER_TITLE} backToRequestId={requestId}>
      <SlotPicker
        viewerId={viewerId}
        tutorId={booking.tutorId}
        preferredTimes={requestQuery.data?.preferredTimes ?? []}
        mutation={bookSlot}
        toVariables={(slotId) => ({ bookingId: booking.id, slotId, tutorId: booking.tutorId })}
        copy={BOOK_COPY}
        emptyMessage={NO_SLOTS_MESSAGE}
      />
    </BookingLayout>
  );
}
