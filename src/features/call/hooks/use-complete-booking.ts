'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { bookingKeys } from '@/features/bookings/keys';
import { requestKeys } from '@/features/requests/keys';

import { callKeys } from '../keys';
import { completeBooking } from '../queries';

/** R-06: leaving the call marks the session completed. The database decides if it may. */
export function useCompleteBooking(viewerId: string, bookingId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => completeBooking(bookingId),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingKeys.detail(viewerId, bookingId) }),
        queryClient.invalidateQueries({ queryKey: bookingKeys.sessions(viewerId) }),
        queryClient.invalidateQueries({ queryKey: callKeys.access(viewerId, bookingId) }),
        // A finished session leaves "Your requests" on /requests (R-11).
        queryClient.invalidateQueries({ queryKey: requestKeys.ownList(viewerId) }),
      ]),
  });
}
