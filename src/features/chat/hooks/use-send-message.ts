'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { bookingKeys } from '@/features/bookings/keys';

import { chatKeys } from '../keys';
import { mergeMessages, type ChatMessage } from '../merge-messages';
import { ChatSendError, sendChatMessage } from '../queries';

type ChatCacheData = {
  messages: ChatMessage[];
  hasMoreHistory: boolean;
};

export function useSendMessage(viewerId: string, bookingId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ content }: { content: string }) => sendChatMessage(bookingId, content),
    // CS-03: commit to cache only after the server persists and returns the row.
    onSuccess: (saved) => {
      queryClient.setQueryData<ChatCacheData>(chatKeys.messages(viewerId, bookingId), (prev) => {
        if (!prev) {
          return { messages: [saved], hasMoreHistory: false };
        }
        return {
          ...prev,
          messages: mergeMessages(prev.messages, saved),
        };
      });
    },
    onError: (err) => {
      if (err instanceof ChatSendError && err.isClosed) {
        void queryClient.invalidateQueries({ queryKey: bookingKeys.detail(viewerId, bookingId) });
      }
    },
  });
}
