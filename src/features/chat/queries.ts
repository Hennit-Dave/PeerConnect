import { createClient } from '@/lib/supabase/browser';
import { currentUtcIso } from '@/lib/time/format';
import type { Database } from '@/types/database.types';

import type { ChatListRow } from './chat-list';
import { CHAT_LIST_LIMIT, CHAT_MESSAGE_LIMIT, CHAT_UNREAD_SCAN_LIMIT } from './constants';
import {
  toChatListErrorMessage,
  toChatLoadErrorMessage,
  toChatSendErrorMessage,
} from './error-messages';
import { normalizeFetchedMessages, type ChatMessage } from './merge-messages';

type MessageRow = Database['public']['Tables']['messages']['Row'];

export class ChatSendError extends Error {
  readonly isClosed: boolean;

  constructor(message: string, isClosed: boolean) {
    super(message);
    this.name = 'ChatSendError';
    this.isClosed = isClosed;
  }
}

function mapMessageRow(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    bookingId: row.booking_id,
    senderId: row.sender_id,
    content: row.content,
    createdAt: row.created_at,
    readAt: row.read_at,
  };
}

export function parseRealtimeMessageRow(record: Record<string, unknown>): ChatMessage | null {
  const { id, booking_id, sender_id, content, created_at, read_at } = record;
  if (
    typeof id !== 'string' ||
    typeof booking_id !== 'string' ||
    typeof sender_id !== 'string' ||
    typeof content !== 'string' ||
    typeof created_at !== 'string'
  ) {
    return null;
  }
  if (read_at !== null && typeof read_at !== 'string') {
    return null;
  }
  return {
    id,
    bookingId: booking_id,
    senderId: sender_id,
    content,
    createdAt: created_at,
    readAt: read_at,
  };
}

export async function fetchBookingMessages(bookingId: string): Promise<{
  messages: ChatMessage[];
  hasMoreHistory: boolean;
}> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('messages')
    .select('id, booking_id, sender_id, content, created_at, read_at')
    .eq('booking_id', bookingId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(CHAT_MESSAGE_LIMIT);

  if (error) {
    throw new Error(toChatLoadErrorMessage(error.message));
  }

  return normalizeFetchedMessages((data ?? []).map(mapMessageRow));
}

export async function sendChatMessage(bookingId: string, content: string): Promise<ChatMessage> {
  const supabase = createClient();
  // SEC-02: never send sender_id, id, created_at, or read_at from the browser.
  const { data, error } = await supabase
    .from('messages')
    .insert({ booking_id: bookingId, content })
    .select('id, booking_id, sender_id, content, created_at, read_at')
    .single();

  if (error) {
    const isClosed = error.message.toLowerCase().includes('chat_closed');
    throw new ChatSendError(toChatSendErrorMessage(error.message), isClosed);
  }

  return mapMessageRow(data);
}

export async function markBookingMessagesRead(bookingId: string, viewerId: string): Promise<void> {
  const supabase = createClient();
  const readAt = currentUtcIso();

  const { error: msgError } = await supabase
    .from('messages')
    .update({ read_at: readAt })
    .eq('booking_id', bookingId)
    .neq('sender_id', viewerId)
    .is('read_at', null);

  if (msgError) {
    throw new Error(msgError.message);
  }

  const { error: noticeError } = await supabase
    .from('notifications')
    .update({ read_at: readAt })
    .eq('user_id', viewerId)
    .eq('type', 'new_message')
    .is('read_at', null)
    .contains('payload', { booking_id: bookingId });

  if (noticeError) {
    throw new Error(noticeError.message);
  }
}

/**
 * The viewer's bookings for the chat list, each with the other person's name and at most its
 * newest message. RLS returns only bookings and messages the viewer takes part in (N-11).
 */
export async function fetchChatListRows(): Promise<{ rows: ChatListRow[]; isCapped: boolean }> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('bookings')
    .select(
      'id, status, created_at, requester_id, tutor_id, tutor:profiles!bookings_tutor_id_fkey(full_name), requester:profiles!bookings_requester_id_fkey(full_name), messages(sender_id, content, created_at)',
    )
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .order('created_at', { referencedTable: 'messages', ascending: false })
    .limit(1, { referencedTable: 'messages' })
    .limit(CHAT_LIST_LIMIT);

  if (error) throw new Error(toChatListErrorMessage(error.message));

  const rows = data.map((row) => {
    const newest = row.messages[0];
    return {
      bookingId: row.id,
      status: row.status,
      createdAt: row.created_at,
      requester: { id: row.requester_id, fullName: row.requester?.full_name ?? null },
      tutor: { id: row.tutor_id, fullName: row.tutor?.full_name ?? null },
      lastMessage: newest
        ? { senderId: newest.sender_id, content: newest.content, createdAt: newest.created_at }
        : null,
    };
  });

  return { rows, isCapped: data.length >= CHAT_LIST_LIMIT };
}

/** Bookings holding a message from the other person that the viewer has not read. */
export async function fetchUnreadBookingIds(viewerId: string): Promise<Set<string>> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('messages')
    .select('booking_id')
    .is('read_at', null)
    .neq('sender_id', viewerId)
    .order('created_at', { ascending: false })
    .limit(CHAT_UNREAD_SCAN_LIMIT);

  if (error) throw new Error(toChatListErrorMessage(error.message));

  return new Set(data.map((row) => row.booking_id));
}
