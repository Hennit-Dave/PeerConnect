import { CHAT_MESSAGE_LIMIT } from './constants';

export type ChatMessage = {
  id: string;
  bookingId: string;
  senderId: string;
  content: string;
  createdAt: string;
  readAt: string | null;
};

function compareMessages(a: ChatMessage, b: ChatMessage): number {
  if (a.createdAt < b.createdAt) return -1;
  if (a.createdAt > b.createdAt) return 1;
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

/** Converts newest-first fetched rows into oldest-first display order. */
export function normalizeFetchedMessages(rows: ChatMessage[]): {
  messages: ChatMessage[];
  hasMoreHistory: boolean;
} {
  const sorted = [...rows].sort(compareMessages);
  return {
    messages: sorted,
    hasMoreHistory: rows.length >= CHAT_MESSAGE_LIMIT,
  };
}

/** Deduplicates by id, maintains chronological order, and retains the newest limit. */
export function mergeMessages(
  existing: ChatMessage[],
  incoming: ChatMessage,
  limit = CHAT_MESSAGE_LIMIT,
): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  byId.set(incoming.id, incoming);
  const sorted = Array.from(byId.values()).sort(compareMessages);
  if (sorted.length <= limit) return sorted;
  return sorted.slice(sorted.length - limit);
}
