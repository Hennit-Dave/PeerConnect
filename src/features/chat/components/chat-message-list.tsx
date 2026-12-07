'use client';

import type { MutableRefObject } from 'react';
import { useEffect, useRef } from 'react';

import { Button } from '@/components/ui/button';
import { formatChatTimestamp } from '@/lib/time/format';

import { CHAT_HISTORY_CAP_COPY } from '../constants';
import type { ChatMessage } from '../merge-messages';

type ChatMessageListProps = {
  messages: ChatMessage[];
  viewerId: string;
  partnerName: string;
  hasMoreHistory: boolean;
  isNearBottomRef: MutableRefObject<boolean>;
  showJumpButton: boolean;
  onReachBottom: () => void;
  onLeaveBottom: () => void;
};

export function ChatMessageList({
  messages,
  viewerId,
  partnerName,
  hasMoreHistory,
  isNearBottomRef,
  showJumpButton,
  onReachBottom,
  onLeaveBottom,
}: ChatMessageListProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const hasScrolledInitialRef = useRef(false);

  function scrollToBottom() {
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
    isNearBottomRef.current = true;
  }

  useEffect(() => {
    const container = scrollRef.current;
    if (!container || messages.length === 0) return;

    const last = messages[messages.length - 1];
    const shouldScroll =
      !hasScrolledInitialRef.current || last.senderId === viewerId || isNearBottomRef.current;

    if (shouldScroll) {
      hasScrolledInitialRef.current = true;
      container.scrollTop = container.scrollHeight;
      isNearBottomRef.current = true;
    }
  }, [isNearBottomRef, messages, viewerId]);

  function handleScroll() {
    const container = scrollRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    if (distanceFromBottom <= 48) {
      isNearBottomRef.current = true;
      onReachBottom();
    } else {
      isNearBottomRef.current = false;
      onLeaveBottom();
    }
  }

  function handleJumpToLatest() {
    scrollToBottom();
    onReachBottom();
  }

  if (messages.length === 0) {
    return (
      // Same height as the list, so the input does not jump when the first message arrives.
      <p className="flex min-h-48 items-center justify-center rounded-input bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
        No messages yet. Say hello or coordinate what you want to cover.
      </p>
    );
  }

  return (
    <div className="relative flex flex-col gap-2">
      {hasMoreHistory ? (
        <p className="rounded-input bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant">
          {CHAT_HISTORY_CAP_COPY}
        </p>
      ) : null}

      <div className="relative">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          role="log"
          aria-live="polite"
          aria-label="Chat messages"
          tabIndex={0}
          className="flex max-h-96 min-h-48 flex-col gap-1 overflow-y-auto rounded-input border border-outline-variant bg-surface p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {messages.map((msg, index) => {
            const isOwn = msg.senderId === viewerId;
            const timeLabel = formatChatTimestamp(msg.createdAt);
            // Messages from one person sit close; a change of speaker gets more room.
            const isNewSpeaker = index > 0 && messages[index - 1].senderId !== msg.senderId;
            const sideClass = isOwn
              ? 'self-end bg-primary-container text-primary-on-container'
              : 'self-start border border-outline-variant bg-surface-container-lowest text-on-surface';
            return (
              <article
                key={msg.id}
                className={`flex max-w-5/6 flex-col gap-1 rounded-card px-3.5 py-2.5 ${sideClass} ${isNewSpeaker ? 'mt-2' : ''}`}
              >
                <p className="text-xs font-semibold text-on-surface-variant">
                  {isOwn ? 'You' : partnerName}
                  {timeLabel ? ` · ${timeLabel}` : ''}
                </p>
                <p className="whitespace-pre-wrap break-words text-sm">{msg.content}</p>
              </article>
            );
          })}
        </div>

        {/* Over the list, so the input below does not move when it appears. */}
        {showJumpButton ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center">
            <Button
              type="button"
              variant="secondary"
              onClick={handleJumpToLatest}
              className="pointer-events-auto text-sm shadow-card"
            >
              New message
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
