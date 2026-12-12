import type { CallAccess } from './schemas';

/** How often the call screen asks again while something is about to change (PRD §9). */
export const CALL_POLL_MS = 15_000;
/** Within this long of the opening time, `too_early` polls at CALL_POLL_MS. */
export const CALL_NEAR_OPEN_MS = 15 * 60_000;
/** Further out, one check every few minutes is enough; the text only says "in N hours". */
export const CALL_FAR_POLL_MS = 5 * 60_000;
/** After this long in `preparing`, polling stops and the screen offers Try again. */
export const CALL_PREPARING_LIMIT_MS = 2 * 60_000;

/** The server's answer plus when this device first saw `preparing`, and when it last asked. */
export type TimedCallAccess = CallAccess & {
  preparingSinceMs: number | null;
  fetchedAtMs: number;
};

/** Carries the preparing start across polls, so the 2-minute limit counts from the first one. */
export function withPreparingClock(
  access: CallAccess,
  previous: TimedCallAccess | undefined,
  nowMs: number,
): TimedCallAccess {
  const preparingSinceMs =
    access.state === 'preparing' ? (previous?.preparingSinceMs ?? nowMs) : null;
  return { ...access, preparingSinceMs, fetchedAtMs: nowMs };
}

export function hasPreparingTimedOut(access: TimedCallAccess | undefined): boolean {
  if (access?.state !== 'preparing' || access.preparingSinceMs === null) return false;
  return access.fetchedAtMs - access.preparingSinceMs >= CALL_PREPARING_LIMIT_MS;
}

/**
 * When to ask again, or false to stop. `msUntilOpen` comes from `src/lib/time` (B-07).
 * Ready, ended and waiting for a time never poll: the first two are final for this screen, and
 * a time is picked on another page.
 */
export function nextCallPollMs(
  access: TimedCallAccess | undefined,
  msUntilOpen: number | null,
): number | false {
  if (!access) return false;
  if (access.state === 'preparing') {
    return hasPreparingTimedOut(access) ? false : CALL_POLL_MS;
  }
  if (access.state !== 'too_early') return false;
  if (msUntilOpen === null || Number.isNaN(msUntilOpen) || msUntilOpen <= CALL_NEAR_OPEN_MS) {
    return CALL_POLL_MS;
  }
  return Math.min(CALL_FAR_POLL_MS, msUntilOpen - CALL_NEAR_OPEN_MS);
}
