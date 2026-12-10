'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { requestKeys } from '@/features/requests/keys';
import { createClient } from '@/lib/supabase/browser';

import { toCancelBookingError, type CancelBookingError } from '../error-messages';
import { bookingKeys } from '../keys';
import type { ParticipantBooking } from '../queries';

export function useCancelBooking(viewerId: string, bookingId: string) {
  const queryClient = useQueryClient();

  function readBookingAgain() {
    return queryClient.invalidateQueries({ queryKey: bookingKeys.detail(viewerId, bookingId) });
  }

  return useMutation<void, CancelBookingError, ParticipantBooking>({
    mutationFn: async () => {
      const supabase = createClient();
      // The database takes the caller from the session. No user id is sent (SEC-02).
      const { error } = await supabase.rpc('cancel_booking', { booking_id: bookingId });
      if (error) throw toCancelBookingError(error.message);
    },
    // CS-03: nothing optimistic. The mutation stays pending until the booking is read back.
    onSuccess: () => readBookingAgain(),
    onError: (error) => (error.kind === 'failed' ? undefined : readBookingAgain()),
    onSettled: (_data, _error, { requestId, tutor }) => {
      void queryClient.invalidateQueries({
        queryKey: bookingKeys.forRequest(viewerId, requestId),
      });
      void queryClient.invalidateQueries({ queryKey: bookingKeys.openSlots(viewerId, tutor.id) });
      void queryClient.invalidateQueries({ queryKey: requestKeys.detail(viewerId, requestId) });
      void queryClient.invalidateQueries({ queryKey: requestKeys.ownList(viewerId) });
      void queryClient.invalidateQueries({ queryKey: bookingKeys.sessions(viewerId) });
    },
  });
}
