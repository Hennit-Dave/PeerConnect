'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { requestKeys } from '@/features/requests/keys';
import { createClient } from '@/lib/supabase/browser';

import { toBookSlotError, type BookSlotError } from '../error-messages';
import { bookingKeys } from '../keys';

type BookSlotInput = {
  bookingId: string;
  slotId: string;
  tutorId: string;
};

export function useBookSlot(viewerId: string, requestId: string) {
  const queryClient = useQueryClient();

  function readBookingAgain() {
    return queryClient.invalidateQueries({
      queryKey: bookingKeys.forRequest(viewerId, requestId),
    });
  }

  return useMutation<void, BookSlotError, BookSlotInput>({
    mutationFn: async ({ bookingId, slotId }) => {
      const supabase = createClient();
      // The database takes the caller from the session. No user id is sent (SEC-02).
      const { error } = await supabase.rpc('book_slot', {
        booking_id: bookingId,
        slot_id: slotId,
      });
      if (error) throw toBookSlotError(error.message);
    },
    // CS-03: nothing optimistic. The mutation stays pending until the booking is read back.
    onSuccess: () => readBookingAgain(),
    onError: (error) => (error.kind === 'booking_changed' ? readBookingAgain() : undefined),
    onSettled: (_data, _error, { bookingId, tutorId }) => {
      // `/bookings/[id]` may hold a copy from before this call. Drop it, so it never shows.
      queryClient.removeQueries({ queryKey: bookingKeys.detail(viewerId, bookingId) });
      void queryClient.invalidateQueries({ queryKey: bookingKeys.openSlots(viewerId, tutorId) });
      void queryClient.invalidateQueries({ queryKey: requestKeys.detail(viewerId, requestId) });
      void queryClient.invalidateQueries({ queryKey: bookingKeys.sessions(viewerId) });
    },
  });
}
