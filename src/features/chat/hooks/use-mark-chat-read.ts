'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { notificationKeys } from '@/features/notifications/keys';

import { chatKeys } from '../keys';
import { markBookingMessagesRead } from '../queries';

/** Silent read-marker mutation: never shows UI errors or mutates cache optimistically (CS-03). */
export function useMarkChatRead(viewerId: string, bookingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markBookingMessagesRead(bookingId, viewerId),
    // The list's unread dot and the bell's number clear once the database has the read time.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: chatKeys.list(viewerId) }),
        queryClient.invalidateQueries({ queryKey: notificationKeys.all(viewerId) }),
      ]),
    onError: () => {},
  });
}
