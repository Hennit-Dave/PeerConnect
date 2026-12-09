'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useRef } from 'react';

import { parseChatBookingId } from '../schemas';
import { ChatConversation } from './chat-conversation';
import { ChatList } from './chat-list';

type ChatViewProps = {
  viewerId: string;
};

/**
 * One view that switches between the list and a conversation, at every width.
 *
 * History: opening a chat from the list pushes `/chat?booking=<id>`, and the back button then
 * steps back in history to that same list entry. A conversation opened from a link has no list
 * entry behind it, so the back button replaces it with `/chat` instead. Either way the browser
 * Back button never bounces between the two.
 */
export function ChatView({ viewerId }: ChatViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Lives as long as this page does, so it survives the switch between the two views.
  const hasListBehindRef = useRef(false);

  if (!searchParams.has('booking')) {
    return (
      <ChatList
        viewerId={viewerId}
        onOpenChat={() => {
          hasListBehindRef.current = true;
        }}
      />
    );
  }

  function backToList() {
    if (hasListBehindRef.current) {
      hasListBehindRef.current = false;
      router.back();
      return;
    }
    router.replace('/chat');
  }

  const bookingId = parseChatBookingId(searchParams.get('booking'));
  return (
    <ChatConversation
      key={bookingId ?? 'invalid'}
      viewerId={viewerId}
      bookingId={bookingId}
      onBack={backToList}
    />
  );
}
