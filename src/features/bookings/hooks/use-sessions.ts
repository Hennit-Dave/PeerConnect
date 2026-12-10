'use client';

import { useQuery } from '@tanstack/react-query';

import { bookingKeys } from '../keys';
import { listSessions } from '../session-queries';

/**
 * Both sections of `/bookings` (R-11). Not live: it reads again when the screen mounts and
 * when the window regains focus, and every booking mutation refreshes it.
 */
export function useSessions(viewerId: string) {
  return useQuery({
    queryKey: bookingKeys.sessions(viewerId),
    queryFn: () => listSessions(viewerId),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}
