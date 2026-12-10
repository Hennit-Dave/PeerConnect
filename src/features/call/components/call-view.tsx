'use client';

import { ButtonLink } from '@/components/ui/button-link';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { BookingLayout } from '@/features/bookings/components/booking-layout';

import { CALL_ERROR_MESSAGE, CALL_UNAVAILABLE_MESSAGE } from '../constants';
import { useCallAccess } from '../hooks/use-call-access';
import { CallRoom } from './call-room';
import { CallStatusPanel } from './call-status-panel';

type CallViewProps = {
  /** Null when the id in the URL is not a uuid: shown like a booking that does not exist. */
  bookingId: string | null;
  viewerId: string;
};

export function CallView({ bookingId, viewerId }: CallViewProps) {
  return (
    <BookingLayout title="Video call" hasSessionsLink>
      {bookingId ? <CallBody bookingId={bookingId} viewerId={viewerId} /> : <CallUnavailable />}
    </BookingLayout>
  );
}

function CallUnavailable() {
  return (
    <EmptyState
      message={CALL_UNAVAILABLE_MESSAGE}
      action={
        <ButtonLink href="/bookings" variant="outline" className="text-sm">
          Back to your sessions
        </ButtonLink>
      }
    />
  );
}

function CallBody({ bookingId, viewerId }: { bookingId: string; viewerId: string }) {
  const { query, isUnavailable, hasTimedOut, tryAgain } = useCallAccess(viewerId, bookingId);
  const access = query.data;

  if (query.isPending) {
    return (
      <p className="text-sm text-on-surface-variant" aria-busy="true">
        Checking your call…
      </p>
    );
  }
  // One panel for a missing or foreign booking, so nothing says which (N-11, SEC-03).
  if (isUnavailable) return <CallUnavailable />;
  if (!access) {
    return <ErrorState message={CALL_ERROR_MESSAGE} onRetry={() => void query.refetch()} />;
  }
  if (access.state === 'ready' && access.roomUrl) {
    return <CallRoom viewerId={viewerId} bookingId={bookingId} roomUrl={access.roomUrl} />;
  }
  return (
    <CallStatusPanel
      bookingId={bookingId}
      access={access}
      hasTimedOut={hasTimedOut}
      isRetrying={query.isFetching}
      onTryAgain={tryAgain}
    />
  );
}
