export const SLOT_TAKEN_MESSAGE = 'That time was just taken. Pick another.';
export const BOOKING_CHANGED_MESSAGE = 'This booking changed. Check its latest state.';
export const BOOKING_GENERIC_MESSAGE = 'Something went wrong. Please try again.';

export type BookSlotFailure = 'slot_taken' | 'booking_changed' | 'failed';

export class BookSlotError extends Error {
  readonly kind: BookSlotFailure;

  constructor(kind: BookSlotFailure, userMessage: string) {
    super(userMessage);
    this.name = 'BookSlotError';
    this.kind = kind;
  }
}

/** Maps `book_slot` error names to fixed sentences. Raw text never reaches the screen (SEC-06). */
export function toBookSlotError(rawMessage: string): BookSlotError {
  if (rawMessage.includes('slot_unavailable')) {
    return new BookSlotError('slot_taken', SLOT_TAKEN_MESSAGE);
  }
  if (rawMessage.includes('wrong_state')) {
    return new BookSlotError('booking_changed', BOOKING_CHANGED_MESSAGE);
  }
  return new BookSlotError('failed', BOOKING_GENERIC_MESSAGE);
}
