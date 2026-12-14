'use client';

import { useQuery } from '@tanstack/react-query';

import { NOTIFICATION_REFRESH_MS } from '../constants';
import { notificationKeys } from '../keys';
import { countUnreadNotifications } from '../queries';

/**
 * The number on the bell: read on load, when the window regains focus, and every minute. If a
 * read fails the bell keeps the last number it had, and the next read corrects it.
 */
export function useUnreadCount(viewerId: string): number | undefined {
  return useQuery({
    queryKey: notificationKeys.unreadCount(viewerId),
    queryFn: () => countUnreadNotifications(viewerId),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: NOTIFICATION_REFRESH_MS,
  }).data;
}
