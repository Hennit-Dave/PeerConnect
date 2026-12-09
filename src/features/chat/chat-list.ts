import { displayName } from '@/features/profile/display-name';
import type { Enums } from '@/types/database.types';

import { CHAT_OWN_PREFIX } from './constants';

type BookingStatus = Enums<'booking_status'>;

export type ChatListParticipant = {
  id: string;
  fullName: string | null;
};

export type ChatListLastMessage = {
  senderId: string;
  content: string;
  createdAt: string;
};

/** One booking as the list query returns it, with at most its newest message. */
export type ChatListRow = {
  bookingId: string;
  status: BookingStatus;
  createdAt: string;
  requester: ChatListParticipant;
  tutor: ChatListParticipant;
  lastMessage: ChatListLastMessage | null;
};

export type ChatListItem = {
  bookingId: string;
  partnerId: string;
  partnerName: string;
  status: BookingStatus;
  /** N-12: no new messages once the booking is completed or cancelled. */
  isClosed: boolean;
  /** The newest message on one line, or null when nobody has written yet. */
  lastLine: string | null;
  lastMessageAt: string | null;
  hasUnread: boolean;
};

/** The newest message as one line, with "You: " when the viewer sent it. */
export function lastMessageLine(message: ChatListLastMessage, viewerId: string): string {
  const oneLine = message.content.replace(/\s+/g, ' ').trim();
  return message.senderId === viewerId ? `${CHAT_OWN_PREFIX}${oneLine}` : oneLine;
}

function timeValue(iso: string): number {
  const value = Date.parse(iso);
  return Number.isNaN(value) ? 0 : value;
}

/** Last message time, or the booking's creation time when the chat is still empty. */
function activityTime(row: ChatListRow): number {
  return timeValue(row.lastMessage?.createdAt ?? row.createdAt);
}

/**
 * The viewer's chats, most recent activity first. `unreadBookingIds` holds the bookings with
 * a message from the other person that the viewer has not read.
 */
export function buildChatList(
  rows: ChatListRow[],
  unreadBookingIds: ReadonlySet<string>,
  viewerId: string,
): ChatListItem[] {
  const sorted = [...rows].sort((a, b) => {
    const byActivity = activityTime(b) - activityTime(a);
    if (byActivity !== 0) return byActivity;
    return a.bookingId < b.bookingId ? -1 : 1;
  });

  return sorted.map((row) => {
    const partner = row.requester.id === viewerId ? row.tutor : row.requester;
    return {
      bookingId: row.bookingId,
      partnerId: partner.id,
      partnerName: displayName(partner.fullName),
      status: row.status,
      isClosed: row.status === 'completed' || row.status === 'cancelled',
      lastLine: row.lastMessage ? lastMessageLine(row.lastMessage, viewerId) : null,
      lastMessageAt: row.lastMessage?.createdAt ?? null,
      hasUnread: unreadBookingIds.has(row.bookingId),
    };
  });
}
