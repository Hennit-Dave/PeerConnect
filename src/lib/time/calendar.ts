import type { UtcTimeRange } from './format';

/** The YYYY-MM-DD of a calendar picker's date, which is already in the browser's zone. */
export function calendarDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The picker date for a YYYY-MM-DD key: that calendar day at local midnight. */
export function dateFromCalendarKey(key: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) return undefined;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** True when the whole span sits inside one of the ranges. Compares instants, not wall clocks. */
export function isWithinUtcRanges(
  startUtc: string,
  endUtc: string,
  ranges: readonly UtcTimeRange[],
): boolean {
  const start = Date.parse(startUtc);
  const end = Date.parse(endUtc);
  return ranges.some(
    (range) => Date.parse(range.start_utc) <= start && end <= Date.parse(range.end_utc),
  );
}
