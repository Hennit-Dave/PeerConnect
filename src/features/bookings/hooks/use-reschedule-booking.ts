'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { requestKeys } from '@/features/requests/keys';
import { createClient } from '@/lib/supabase/browser';

import {
  BOOKING_GENERIC_MESSAGE,
  RescheduleBookingError,
  toRescheduleBookingError,
} from '../error-messages';
import { bookingKeys } from '../keys';
import { parseRescheduleInput } from '../schemas';

export type RescheduleBookingInput = {
  slotId: string;
  tutorId: string;
  requestId: string;
};

export function useRescheduleBooking(viewerId: string, bookingId: string) {
  const queryClient = useQueryClient();

  function readBookingAgain() {
    return queryClient.invalidateQueries({ queryKey: bookingKeys.detail(viewerId, bookingId) });
  }

  return useMutation<void, RescheduleBookingError, RescheduleBookingInput>({
    mutationFn: async ({ slotId }) => {
      const input = parseRescheduleInput({ bookingId, newSlotId: slotId });
      if (!input) throw new RescheduleBookingError('failed', BOOKING_GENERIC_MESSAGE);

      const supabase = createClient();
      // The database takes the caller from the session. No user id is sent (SEC-02).
      const { error } = await supabase.rpc('reschedule_booking', {
        booking_id: input.bookingId,
        new_slot_id: input.newSlotId,
      });
      if (error) throw toRescheduleBookingError(error.message);
    },
    // CS-03: nothing optimistic. The mutation stays pending until the booking is read back.
    onSuccess: () => readBookingAgain(),
    // Every refusal except a lost slot or an unknown failure means the booking itself changed.
    onError: (error) =>
      error.kind === 'failed' || error.kind === 'slot_taken' ? undefined : readBookingAgain(),
    onSettled: (_data, _error, { tutorId, requestId }) => {
      void queryClient.invalidateQueries({ queryKey: bookingKeys.openSlots(viewerId, tutorId) });
      void queryClient.invalidateQueries({
        queryKey: bookingKeys.forRequest(viewerId, requestId),
      });
      void queryClient.invalidateQueries({ queryKey: requestKeys.detail(viewerId, requestId) });
      void queryClient.invalidateQueries({ queryKey: bookingKeys.sessions(viewerId) });
    },
  });
}
