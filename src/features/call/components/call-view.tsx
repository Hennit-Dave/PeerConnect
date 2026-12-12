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

type CallSessionProps = {
  bookingId: string;
  viewerId: string;
};

type CallStatusProps = {
  bookingId: string;
  callAccess: ReturnType<typeof useCallAccess>;
};

const CALL_TITLE = 'Video call';

export function CallView({ bookingId, viewerId }: CallViewProps) {
  if (bookingId) return <CallSession bookingId={bookingId} viewerId={viewerId} />;
  return (
    <BookingLayout title={CALL_TITLE} hasSessionsLink>
      <CallUnavailable />
    </BookingLayout>
  );
}

/** Only the live call gets the wide page; every other state keeps the reading column. */
function CallSession({ bookingId, viewerId }: CallSessionProps) {
  const callAccess = useCallAccess(viewerId, bookingId);
  const access = callAccess.query.data;

  if (!callAccess.isUnavailable && access?.state === 'ready' && access.roomUrl) {
    return (
      <BookingLayout title={CALL_TITLE} hasSessionsLink isWide>
        <CallRoom viewerId={viewerId} bookingId={bookingId} roomUrl={access.roomUrl} />
      </BookingLayout>
    );
  }
  return (
    <BookingLayout title={CALL_TITLE} hasSessionsLink>
      <CallStatus bookingId={bookingId} callAccess={callAccess} />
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

function CallStatus({ bookingId, callAccess }: CallStatusProps) {
  const { query, isUnavailable, hasTimedOut, tryAgain } = callAccess;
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
