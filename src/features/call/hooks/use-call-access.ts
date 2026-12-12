'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { currentEpochMs, msUntilUtc } from '@/lib/time/countdown';

import {
  hasPreparingTimedOut,
  nextCallPollMs,
  type TimedCallAccess,
  withPreparingClock,
} from '../call-polling';
import { callKeys } from '../keys';
import { CallUnavailableError, getCallAccess } from '../queries';

type Options = {
  /** False skips the call entirely, for a session that cannot have a call. */
  enabled?: boolean;
};

/**
 * Asks the database where the call stands (N-15). The device clock only paces the polling and
 * the countdown text: the screen moves on when the server says so, never before.
 */
export function useCallAccess(
  viewerId: string,
  bookingId: string,
  { enabled = true }: Options = {},
) {
  const queryClient = useQueryClient();
  const queryKey = callKeys.access(viewerId, bookingId);

  const query = useQuery({
    queryKey,
    enabled,
    queryFn: async (): Promise<TimedCallAccess> => {
      const access = await getCallAccess(bookingId);
      const previous = queryClient.getQueryData<TimedCallAccess>(queryKey);
      return withPreparingClock(access, previous, currentEpochMs());
    },
    refetchInterval: ({ state }) =>
      nextCallPollMs(state.data, state.data?.opensAtUtc ? msUntilUtc(state.data.opensAtUtc) : null),
    // Once the call is on screen, coming back to the tab must not swap it for another state.
    refetchOnWindowFocus: ({ state }) => state.data?.state !== 'ready',
    refetchOnReconnect: ({ state }) => state.data?.state !== 'ready',
    // A refusal will not change on a second try.
    retry: (failureCount, error) => !(error instanceof CallUnavailableError) && failureCount < 2,
  });

  /** Starts the 2-minute preparing window again and asks at once. */
  function tryAgain() {
    queryClient.setQueryData<TimedCallAccess>(queryKey, (current) =>
      current ? { ...current, preparingSinceMs: null } : current,
    );
    void query.refetch();
  }

  return {
    query,
    isUnavailable: query.error instanceof CallUnavailableError,
    hasTimedOut: hasPreparingTimedOut(query.data),
    tryAgain,
  };
}
