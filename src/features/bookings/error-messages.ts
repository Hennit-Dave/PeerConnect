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

/** What the slot picker needs from any error its mutation can throw. */
export type SlotChoiceError = Error & { readonly kind: string };

export const RESCHEDULE_NOT_ALLOWED_MESSAGE = 'You cannot change the time of this session.';
export const RESCHEDULE_TOO_LATE_MESSAGE =
  'The session starts in less than 1 hour, so its time can no longer be changed. You can still cancel it.';
export const RESCHEDULE_LIMIT_ERROR_MESSAGE =
  'This session has already been moved twice. To change the time again, cancel it and post a new request.';

export type RescheduleBookingFailure =
  'slot_taken' | 'too_late' | 'limit_reached' | 'booking_changed' | 'not_allowed' | 'failed';

export class RescheduleBookingError extends Error {
  readonly kind: RescheduleBookingFailure;

  constructor(kind: RescheduleBookingFailure, userMessage: string) {
    super(userMessage);
    this.name = 'RescheduleBookingError';
    this.kind = kind;
  }
}

const RESCHEDULE_ERRORS: ReadonlyArray<[string, RescheduleBookingFailure, string]> = [
  ['slot_unavailable', 'slot_taken', SLOT_TAKEN_MESSAGE],
  ['too_late', 'too_late', RESCHEDULE_TOO_LATE_MESSAGE],
  ['reschedule_limit', 'limit_reached', RESCHEDULE_LIMIT_ERROR_MESSAGE],
  ['wrong_state', 'booking_changed', BOOKING_CHANGED_MESSAGE],
  ['not_allowed', 'not_allowed', RESCHEDULE_NOT_ALLOWED_MESSAGE],
];

/** Maps `reschedule_booking` error names to fixed sentences (SEC-06, DS-14). */
export function toRescheduleBookingError(rawMessage: string): RescheduleBookingError {
  const match = RESCHEDULE_ERRORS.find(([code]) => rawMessage.includes(code));
  if (!match) return new RescheduleBookingError('failed', BOOKING_GENERIC_MESSAGE);
  const [, kind, message] = match;
  return new RescheduleBookingError(kind, message);
}
