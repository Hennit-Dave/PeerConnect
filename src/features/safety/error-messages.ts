export const REPORT_REFUSED_MESSAGE = 'You cannot send this report.';
export const REPORT_FAILED_MESSAGE =
  'Your report was not sent. Check your connection and try again.';
export const BLOCK_LOAD_FAILED_MESSAGE = 'Could not load your block settings. Try again.';
export const BLOCK_FAILED_MESSAGE = 'Nothing was blocked. Check your connection and try again.';
export const UNBLOCK_FAILED_MESSAGE = 'Still blocked. Check your connection and try again.';

const UNIQUE_VIOLATION = '23505';

/**
 * Refusals the same report would meet again: a policy or grant (42501), a check (23514) or a
 * missing person (23503). One sentence for all of them, so nothing about the other person shows.
 */
const REFUSED_CODES = new Set(['42501', '23514', '23503']);

/** Maps the database's error code to a fixed sentence (SEC-06, DS-14). */
export function toReportErrorMessage(code: string): string {
  return REFUSED_CODES.has(code) ? REPORT_REFUSED_MESSAGE : REPORT_FAILED_MESSAGE;
}

/** L-13 allows one block per pair, so a second one means the person is already blocked. */
export function isAlreadyBlocked(code: string): boolean {
  return code === UNIQUE_VIOLATION;
}
