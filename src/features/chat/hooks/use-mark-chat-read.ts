'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { chatKeys } from '../keys';
import { markBookingMessagesRead } from '../queries';

/** Silent read-marker mutation: never shows UI errors or mutates cache optimistically (CS-03). */
export function useMarkChatRead(viewerId: string, bookingId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => markBookingMessagesRead(bookingId, viewerId),
    // The list's unread dot clears once the database has the read time.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chatKeys.list(viewerId) }),
    onError: () => {},
  });
}
