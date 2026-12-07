'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import type { Database } from '@/types/database.types';

import { CHAT_LIVE_PAUSED_COPY } from '../constants';
import { useBookingChatChannel } from '../hooks/use-booking-chat-channel';
import { useBookingMessages } from '../hooks/use-booking-messages';
import { useMarkChatRead } from '../hooks/use-mark-chat-read';
import { useSendMessage } from '../hooks/use-send-message';
import { ChatComposer } from './chat-composer';
import { ChatMessageList } from './chat-message-list';

type BookingStatus = Database['public']['Enums']['booking_status'];

type ChatPanelProps = {
  bookingId: string;
  bookingStatus: BookingStatus;
  viewerId: string;
  partnerName: string;
};

export function ChatPanel({ bookingId, bookingStatus, viewerId, partnerName }: ChatPanelProps) {
  const isClosed = bookingStatus !== 'confirmed';
  const isNearBottomRef = useRef(true);
  const hasMarkedInitialRef = useRef(false);
  const [showJumpButton, setShowJumpButton] = useState(false);

  const messagesQuery = useBookingMessages(viewerId, bookingId);
  const sendMutation = useSendMessage(viewerId, bookingId);
  const { mutate: markRead } = useMarkChatRead(viewerId, bookingId);

  const handleIncomingFromOther = useCallback(() => {
    markRead();
    if (!isNearBottomRef.current) {
      setShowJumpButton(true);
    }
  }, [markRead]);

  const { connectionState, reconnect } = useBookingChatChannel(
    viewerId,
    bookingId,
    handleIncomingFromOther,
  );

  useEffect(() => {
    if (messagesQuery.isSuccess && !hasMarkedInitialRef.current) {
      hasMarkedInitialRef.current = true;
      markRead();
    }
  }, [markRead, messagesQuery.isSuccess]);

  const handleReachBottom = useCallback(() => {
    setShowJumpButton(false);
  }, []);

  const handleLeaveBottom = useCallback(() => {}, []);

  async function handleSend(content: string) {
    await sendMutation.mutateAsync({ content });
  }

  return (
    <section
      aria-labelledby="chat-heading"
      className="flex flex-col gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="chat-heading" className="text-lg font-semibold text-on-surface">
          Chat with {partnerName}
        </h2>
      </div>

      {connectionState === 'paused' && !isClosed ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-input bg-surface-container-low px-3 py-2 text-sm text-on-surface"
        >
          <span>{CHAT_LIVE_PAUSED_COPY}</span>
          <Button type="button" variant="outline" onClick={reconnect}>
            Reconnect
          </Button>
        </div>
      ) : null}

      {messagesQuery.isPending ? (
        <div className="flex flex-col gap-2 py-2" aria-label="Loading messages">
          <div className="h-12 w-3/4 animate-pulse rounded-card bg-surface-container-low" />
          <div className="h-12 w-2/3 self-end animate-pulse rounded-card bg-surface-container-low" />
        </div>
      ) : messagesQuery.isError ? (
        <ErrorState
          message={messagesQuery.error.message}
          onRetry={() => void messagesQuery.refetch()}
        />
      ) : (
        <ChatMessageList
          messages={messagesQuery.data.messages}
          viewerId={viewerId}
          partnerName={partnerName}
          hasMoreHistory={messagesQuery.data.hasMoreHistory}
          isNearBottomRef={isNearBottomRef}
          showJumpButton={showJumpButton}
          onReachBottom={handleReachBottom}
          onLeaveBottom={handleLeaveBottom}
        />
      )}

      <ChatComposer
        isClosed={isClosed}
        isPending={sendMutation.isPending}
        errorMessage={sendMutation.error ? sendMutation.error.message : null}
        onSend={handleSend}
        onClearError={() => sendMutation.reset()}
      />
    </section>
  );
}
