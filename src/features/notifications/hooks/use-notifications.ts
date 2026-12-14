'use client';

import { useInfiniteQuery } from '@tanstack/react-query';

import { NOTIFICATION_REFRESH_MS } from '../constants';
import { notificationKeys } from '../keys';
import type { NotificationCursor } from '../notification-page';
import { listNotifications } from '../queries';

/** The list on `/notifications`. Not live: it reads again as often as the bell does. */
export function useNotifications(viewerId: string) {
  return useInfiniteQuery({
    queryKey: notificationKeys.list(viewerId),
    initialPageParam: undefined as NotificationCursor | undefined,
    queryFn: ({ pageParam }) => listNotifications(viewerId, pageParam),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchInterval: NOTIFICATION_REFRESH_MS,
    // Offline, the default waits in silence. This one fails, so the screen can say so (C-14).
    networkMode: 'always',
    refetchOnReconnect: true,
  });
}
