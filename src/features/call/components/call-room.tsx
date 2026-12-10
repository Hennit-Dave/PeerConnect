'use client';

import { useRouter } from 'next/navigation';
import { useRef } from 'react';

import { useCompleteBooking } from '../hooks/use-complete-booking';
import { VideoCallFrame } from './video-call-frame';

type CallRoomProps = {
  viewerId: string;
  bookingId: string;
  roomUrl: string;
};

/**
 * The call itself. Leaving marks the session completed (R-06) and returns to the session page,
 * whether the database agrees or not: a refusal there means the session was not yet started or
 * is already closed, and the session page shows which. No error is shown here.
 */
export function CallRoom({ viewerId, bookingId, roomUrl }: CallRoomProps) {
  const router = useRouter();
  const completeBooking = useCompleteBooking(viewerId, bookingId);
  // The room's own button and ours can both report a leave; only the first counts (CS-05).
  const hasLeftRef = useRef(false);

  function leave() {
    if (hasLeftRef.current) return;
    hasLeftRef.current = true;
    completeBooking.mutate(undefined, {
      onSettled: () => router.push(`/bookings/${bookingId}`),
    });
  }

  return <VideoCallFrame roomUrl={roomUrl} isLeaving={completeBooking.isPending} onLeave={leave} />;
}
