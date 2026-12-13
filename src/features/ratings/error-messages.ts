export const RATING_ALREADY_RATED_MESSAGE = 'You have already rated this session.';
export const RATING_NOT_ALLOWED_MESSAGE =
  'You cannot rate this session. Only the two people in a completed session can.';
export const RATING_SEND_FAILED_MESSAGE =
  'Your rating was not saved. Check your connection and try again.';
export const RATING_LOAD_FAILED_MESSAGE = 'Could not load your rating. Try again.';

export type SubmitRatingFailure = 'already_rated' | 'not_allowed' | 'failed';

export class SubmitRatingError extends Error {
  readonly kind: SubmitRatingFailure;

  constructor(kind: SubmitRatingFailure, userMessage: string) {
    super(userMessage);
    this.name = 'SubmitRatingError';
    this.kind = kind;
  }
}

const UNIQUE_VIOLATION = '23505';
const INSUFFICIENT_PRIVILEGE = '42501';

/**
 * Maps the database's error code to a fixed sentence (SEC-06, DS-14). A row-level security
 * refusal and a missing grant share one code. A dropped connection has no code.
 */
export function toSubmitRatingError(code: string): SubmitRatingError {
  if (code === UNIQUE_VIOLATION) {
    return new SubmitRatingError('already_rated', RATING_ALREADY_RATED_MESSAGE);
  }
  if (code === INSUFFICIENT_PRIVILEGE) {
    return new SubmitRatingError('not_allowed', RATING_NOT_ALLOWED_MESSAGE);
  }
  return new SubmitRatingError('failed', RATING_SEND_FAILED_MESSAGE);
}
