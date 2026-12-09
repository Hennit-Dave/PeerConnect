import { isUuid } from '@/lib/text/is-uuid';

import { CHAT_MAX_LENGTH } from './constants';

export type DraftParseResult = { ok: true; content: string } | { ok: false; error: string };

/**
 * True when the box holds at least one character that is not a space or line break. The Send
 * button and the send path both use it, so they never disagree about an empty draft. Length is
 * not checked here: an over-long draft can still be sent, and the send path explains the limit.
 */
export function hasMessageText(raw: string): boolean {
  return raw.trim().length > 0;
}

/** Trims outer whitespace while preserving internal newlines and validates message length. */
export function parseMessageDraft(raw: string): DraftParseResult {
  const trimmed = raw.trim();
  if (!hasMessageText(raw)) {
    return { ok: false, error: 'Write a message first.' };
  }
  if (trimmed.length > CHAT_MAX_LENGTH) {
    return {
      ok: false,
      error: 'Messages must be 1,000 characters or fewer.',
    };
  }
  return { ok: true, content: trimmed };
}

/**
 * The booking id from `/chat?booking=`. Anything that is not one plain uuid is null, so a
 * malformed link shows the same "not available" state as a booking the viewer cannot see.
 */
export function parseChatBookingId(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  return isUuid(raw) ? raw.toLowerCase() : null;
}
