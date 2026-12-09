'use client';

import { useQuery } from '@tanstack/react-query';

import { buildChatList } from '../chat-list';
import { chatKeys } from '../keys';
import { fetchChatListRows, fetchUnreadBookingIds } from '../queries';

/**
 * The chat list. It is not live: it refreshes when the screen mounts and when the window
 * regains focus. Live updates stay on the one channel per open conversation (N-06, CS-02).
 */
export function useChatList(viewerId: string) {
  return useQuery({
    queryKey: chatKeys.list(viewerId),
    queryFn: async () => {
      const [{ rows, isCapped }, unread] = await Promise.all([
        fetchChatListRows(),
        fetchUnreadBookingIds(viewerId),
      ]);
      return { items: buildChatList(rows, unread, viewerId), isCapped };
    },
    enabled: Boolean(viewerId),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });
}
