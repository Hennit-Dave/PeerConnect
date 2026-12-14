'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { bookingKeys } from '@/features/bookings/keys';
import { requestKeys } from '@/features/requests/keys';

import { safetyKeys } from '../keys';
import { blockPerson, unblockPerson } from '../queries';

/** Block and unblock (R-12), and everything on screen that a block changes. */
export function useChangeBlock(viewerId: string, personId: string) {
  const queryClient = useQueryClient();

  const options = {
    networkMode: 'always' as const,
    // CS-03: nothing optimistic. The mutation stays pending until the block is read back.
    onSuccess: () => {
      // The server hides or returns the other person's requests and open times (N-08, DB-07).
      void queryClient.invalidateQueries({ queryKey: requestKeys.all(viewerId) });
      void queryClient.invalidateQueries({ queryKey: bookingKeys.openSlots(viewerId, personId) });
      return queryClient.invalidateQueries({ queryKey: safetyKeys.ownBlock(viewerId, personId) });
    },
  };

  const block = useMutation<void, Error>({
    ...options,
    mutationFn: () => blockPerson(viewerId, personId),
  });
  const unblock = useMutation<void, Error>({
    ...options,
    mutationFn: () => unblockPerson(viewerId, personId),
  });

  return { block, unblock };
}
