import { createClient } from '@/lib/supabase/browser';
import { currentUtcIso } from '@/lib/time/format';
import type { Database } from '@/types/database.types';

import { CHAT_MESSAGE_LIMIT } from './constants';
import { toChatLoadErrorMessage, toChatSendErrorMessage } from './error-messages';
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
