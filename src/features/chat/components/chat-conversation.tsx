'use client';

import { ErrorState } from '@/components/ui/error-state';
import { useBooking } from '@/features/bookings/hooks/use-booking';
import { displayName } from '@/features/profile/display-name';

import { useVisualViewportHeight } from '../hooks/use-visual-viewport-height';
import { ChatHeader } from './chat-header';
import { ChatThread } from './chat-thread';
import { ChatUnavailable } from './chat-unavailable';

type ChatConversationProps = {
  viewerId: string;
  /** Null when the link's id is not a valid booking id. */
  bookingId: string | null;
  onBack: () => void;
};

/*
 * `data-chat-view` tells the shell to hold the page to the screen height (`h-chat-viewport`:
 * the part above an iOS keyboard, else `100dvh`), so only the message list scrolls and the
 * message bar stays put above the phone nav or the keyboard. No bottom
 * padding here: the shell's own padding is the only gap between the hint line and the nav.
 */
const FRAME_CLASS = 'mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-3 px-4 pt-3';

export function ChatConversation({ viewerId, bookingId, onBack }: ChatConversationProps) {
  useVisualViewportHeight();
  // getBooking returns null for an id that is malformed, missing or not the viewer's.
  const bookingQuery = useBooking(viewerId, bookingId ?? '');

  if (!bookingId) {
    return (
      <div data-chat-view className={FRAME_CLASS}>
        <ChatHeader onBack={onBack} />
        <ChatUnavailable />
      </div>
    );
  }

  if (bookingQuery.isPending) {
    return (
      <div data-chat-view className={FRAME_CLASS}>
        <ChatHeader onBack={onBack} />
        <p role="status" className="text-sm text-on-surface-variant">
          Loading the chat…
        </p>
      </div>
    );
  }

  if (bookingQuery.isError) {
    return (
      <div data-chat-view className={FRAME_CLASS}>
        <ChatHeader onBack={onBack} />
        <ErrorState
          message={bookingQuery.error.message}
          onRetry={() => void bookingQuery.refetch()}
        />
      </div>
    );
  }

  const booking = bookingQuery.data;
  if (!booking) {
    return (
      <div data-chat-view className={FRAME_CLASS}>
        <ChatHeader onBack={onBack} />
        <ChatUnavailable />
      </div>
    );
  }

  const partner = booking.requester.id === viewerId ? booking.tutor : booking.requester;
  const partnerName = displayName(partner.fullName);

  return (
    <div data-chat-view className={FRAME_CLASS}>
      <ChatHeader
        onBack={onBack}
        partner={{ id: partner.id, name: partnerName }}
        status={booking.status}
      />
      <ChatThread
        bookingId={booking.id}
        bookingStatus={booking.status}
        viewerId={viewerId}
        partnerName={partnerName}
      />
    </div>
  );
}
