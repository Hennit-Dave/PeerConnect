import { CHAT_MAX_LENGTH } from './constants';

export type DraftParseResult = { ok: true; content: string } | { ok: false; error: string };

/** Trims outer whitespace while preserving internal newlines and validates message length. */
export function parseMessageDraft(raw: string): DraftParseResult {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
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
