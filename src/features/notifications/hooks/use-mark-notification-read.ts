'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { notificationKeys } from '../keys';
import { markNotificationRead } from '../queries';

/**
 * Runs beside the navigation and never holds it up. Whatever the database answered, the count
 * and the list are read again, so a failure shows as a row that is still unread (C-06).
 */
export function useMarkNotificationRead(viewerId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: string) => markNotificationRead(viewerId, notificationId),
    onError: () => console.error('mark_notification_read_failed'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationKeys.all(viewerId) }),
  });
}
