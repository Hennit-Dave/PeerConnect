/** Milliseconds since the epoch on this device. Display and polling only; the server decides. */
export function currentEpochMs(): number {
  return Date.now();
}

/** A stored instant as a number to sort by. A bad value sorts as the oldest. */
export function toEpochMs(isoUtc: string): number {
  const value = Date.parse(isoUtc);
  return Number.isNaN(value) ? 0 : value;
}

/** Milliseconds from `nowMs` until `isoUtc`, negative once it has passed. NaN for a bad value. */
export function msUntilUtc(isoUtc: string, nowMs: number = Date.now()): number {
  return Date.parse(isoUtc) - nowMs;
}

/**
 * "in 5 minutes", "in 2 hours", "in 3 days" from `nowMs`. Rounds up, so the text never says a
 * moment has come before it has. Empty for a bad value; "now" once it has passed.
 */
export function formatTimeUntil(
  isoUtc: string,
  nowMs: number = Date.now(),
  locale?: string,
): string {
  const remainingMs = msUntilUtc(isoUtc, nowMs);
  if (Number.isNaN(remainingMs)) return '';
  if (remainingMs <= 0) return 'now';

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const minutes = Math.ceil(remainingMs / 60_000);
  if (minutes < 60) return rtf.format(minutes, 'minute');
  const hours = Math.ceil(remainingMs / 3_600_000);
  if (hours < 24) return rtf.format(hours, 'hour');
  return rtf.format(Math.ceil(remainingMs / 86_400_000), 'day');
}
