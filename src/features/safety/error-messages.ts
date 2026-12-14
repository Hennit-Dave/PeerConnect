export const REPORT_REFUSED_MESSAGE = 'You cannot send this report.';
export const REPORT_FAILED_MESSAGE =
  'Your report was not sent. Check your connection and try again.';
export const REPORT_CAP_MESSAGE =
  'You have sent a lot of reports today. Please try again tomorrow.';
export const BLOCK_LOAD_FAILED_MESSAGE = 'Could not load your block settings. Try again.';
export const BLOCK_FAILED_MESSAGE = 'Nothing was blocked. Check your connection and try again.';
export const UNBLOCK_FAILED_MESSAGE = 'Still blocked. Check your connection and try again.';

const UNIQUE_VIOLATION = '23505';

/**
 * Refusals the same report would meet again: a policy or grant (42501), a check (23514) or a
 * missing person (23503). One sentence for all of them, so nothing about the other person shows.
 */
const REFUSED_CODES = new Set(['42501', '23514', '23503']);

type DatabaseError = { code: string; message: string };

/** Maps the database's error to a fixed sentence (SEC-06, DS-14). */
export function toReportErrorMessage({ code, message }: DatabaseError): string {
  if (message.includes('report_cap_reached')) return REPORT_CAP_MESSAGE;
  return REFUSED_CODES.has(code) ? REPORT_REFUSED_MESSAGE : REPORT_FAILED_MESSAGE;
}

/** L-13 allows one block per pair, so a second one means the person is already blocked. */
export function isAlreadyBlocked(code: string): boolean {
  return code === UNIQUE_VIOLATION;
}
