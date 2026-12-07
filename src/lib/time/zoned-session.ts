import { formatLocalSession } from './format';

export type ZonedSession = {
  when: string;
  timeZone: string;
  /** False when the person's zone is unknown, so `when` is in UTC. */
  isShared: boolean;
};

/** The database knows a few zone names that Intl refuses, and formatting with one throws. */
export function isSupportedTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** One session in one person's clock. A missing or unusable zone reads as UTC (N-20). */
export function sessionInZone(
  startUtc: string,
  endUtc: string,
  timeZone: string | null,
  locale?: string,
): ZonedSession {
  const isShared = timeZone !== null && isSupportedTimeZone(timeZone);
  const zone = isShared ? timeZone : 'UTC';
  return { when: formatLocalSession(startUtc, endUtc, zone, locale), timeZone: zone, isShared };
}
