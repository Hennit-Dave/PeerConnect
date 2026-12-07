'use client';

import { useMutation } from '@tanstack/react-query';

import { markBookingMessagesRead } from '../queries';

/** Silent read-marker mutation: never shows UI errors or mutates cache optimistically (CS-03). */
export function useMarkChatRead(viewerId: string, bookingId: string) {
  return useMutation({
    mutationFn: () => markBookingMessagesRead(bookingId, viewerId),
    onError: () => {},
  });
}
