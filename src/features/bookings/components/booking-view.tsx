'use client';

import { ErrorState } from '@/components/ui/error-state';
import { RequestUnavailable } from '@/features/requests/components/request-unavailable';

import { useBookSlot } from '../hooks/use-book-slot';
import { useBookingForRequest } from '../hooks/use-booking-for-request';
import { BookingLayout } from './booking-layout';
import { BookedPanel, ClosedBookingPanel } from './booking-panels';
import { SlotPicker } from './slot-picker';

type BookingViewProps = {
  requestId: string;
  viewerId: string;
};

const PICKER_TITLE = 'Pick a time';

export function BookingView({ requestId, viewerId }: BookingViewProps) {
  const bookingQuery = useBookingForRequest(viewerId, requestId);
  const bookSlot = useBookSlot(viewerId, requestId);
  const shouldFocusHeading = bookSlot.isSuccess || bookSlot.error?.kind === 'booking_changed';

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

  const panel = { requestId, shouldFocusHeading };
  if (booking.status !== 'confirmed') {
    return <ClosedBookingPanel status={booking.status} {...panel} />;
  }
  if (booking.scheduledStartUtc && booking.scheduledEndUtc) {
    return (
      <BookedPanel
        startUtc={booking.scheduledStartUtc}
        endUtc={booking.scheduledEndUtc}
        {...panel}
      />
    );
  }

  return (
    <BookingLayout title={PICKER_TITLE} backToRequestId={requestId}>
      <SlotPicker
        viewerId={viewerId}
        requestId={requestId}
        bookingId={booking.id}
        tutorId={booking.tutorId}
        bookSlot={bookSlot}
      />
    </BookingLayout>
  );
}
