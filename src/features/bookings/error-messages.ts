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

export const CANCEL_NOT_ALLOWED_MESSAGE = 'You cannot cancel this session.';
export const CANCEL_WRONG_STATE_MESSAGE =
  'This session can no longer be cancelled. It has started or is already closed.';

export type CancelBookingFailure = 'not_allowed' | 'wrong_state' | 'failed';

export class CancelBookingError extends Error {
  readonly kind: CancelBookingFailure;

  constructor(kind: CancelBookingFailure, userMessage: string) {
    super(userMessage);
    this.name = 'CancelBookingError';
    this.kind = kind;
  }
}

/** Maps `cancel_booking` error names to fixed sentences (SEC-06, DS-14). */
export function toCancelBookingError(rawMessage: string): CancelBookingError {
  if (rawMessage.includes('not_allowed')) {
    return new CancelBookingError('not_allowed', CANCEL_NOT_ALLOWED_MESSAGE);
  }
  if (rawMessage.includes('wrong_state')) {
    return new CancelBookingError('wrong_state', CANCEL_WRONG_STATE_MESSAGE);
  }
  return new CancelBookingError('failed', BOOKING_GENERIC_MESSAGE);
}
