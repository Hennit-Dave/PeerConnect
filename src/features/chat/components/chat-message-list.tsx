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
      <p className="rounded-input bg-surface-container-low px-4 py-6 text-center text-sm text-on-surface-variant">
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

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
        tabIndex={0}
        className="flex max-h-96 min-h-48 flex-col gap-3 overflow-y-auto rounded-input border border-outline-variant bg-surface p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {messages.map((msg) => {
          const isOwn = msg.senderId === viewerId;
          const timeLabel = formatChatTimestamp(msg.createdAt);
          return (
            <article
              key={msg.id}
              className={
                isOwn
                  ? 'flex max-w-[85%] flex-col gap-1 self-end rounded-card bg-primary-container px-3.5 py-2.5 text-primary-on-container'
                  : 'flex max-w-[85%] flex-col gap-1 self-start rounded-card border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-on-surface'
              }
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

      {showJumpButton ? (
        <div className="flex justify-center">
          <Button type="button" variant="secondary" onClick={handleJumpToLatest}>
            New message
          </Button>
        </div>
      ) : null}
    </div>
  );
}
