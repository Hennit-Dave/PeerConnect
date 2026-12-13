/**
 * The only module in PeerConnect that converts or formats timestamps (B-07, N-20).
 * Uses the browser Intl API only; persisted values are always UTC ISO strings.
 */

export type UtcTimeRange = {
  start_utc: string;
  end_utc: string;
};

export function getBrowserTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Converts a local calendar date + HH:MM start/end pair into UTC ISO strings. */
export function localDateTimeRangeToUtc(
  date: Date,
  startTime: string,
  endTime: string,
): UtcTimeRange | null {
  const startParts = parseTimeHm(startTime);
  const endParts = parseTimeHm(endTime);
  if (!startParts || !endParts) return null;

  const start = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    startParts.hours,
    startParts.minutes,
    0,
    0,
  );
  const end = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    endParts.hours,
    endParts.minutes,
    0,
    0,
  );
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;

  return {
    start_utc: start.toISOString(),
    end_utc: end.toISOString(),
  };
}

function parseTimeHm(value: string): { hours: number; minutes: number } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return { hours, minutes };
}

/** Client-side UI validation helper only; the database enforces the real rule (B-02, CS-04). */
export function checkUtcRange(range: UtcTimeRange): 'ok' | 'invalid' | 'end_before_start' | 'past' {
  const startMs = Date.parse(range.start_utc);
  const endMs = Date.parse(range.end_utc);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 'invalid';
  if (endMs <= startMs) return 'end_before_start';
  if (startMs <= Date.now()) return 'past';
  return 'ok';
}

/**
 * "Tue, Dec 15, 2:00–3:00 PM PST" in the given zone. A range that crosses midnight names both
 * days: "Mon, Dec 14, 11:30 PM – Tue, Dec 15, 12:30 AM PST".
 */
export function formatUtcRangeInLocalTime(
  startUtc: string,
  endUtc: string,
  timeZone?: string,
  locale?: string,
): string {
  const zone = timeZone ?? getBrowserTimeZone();
  const day = { weekday: 'short', month: 'short', day: 'numeric' } as const;
  const time = { hour: 'numeric', minute: '2-digit' } as const;
  const endTime = { ...time, timeZoneName: 'short' } as const;

  if (localDateKey(startUtc, zone) === localDateKey(endUtc, zone)) {
    return formatRangeText(startUtc, endUtc, zone, { ...day, ...endTime }, locale);
  }
  const start = new Date(startUtc);
  const end = new Date(endUtc);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '';

  const show = (at: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: zone }).format(at);
  return `${show(start, day)}, ${show(start, time)} – ${show(end, day)}, ${show(end, endTime)}`;
}

export function formatLocalDateTime(isoUtc: string, timeZone?: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return '';

  const tz = timeZone ?? getBrowserTimeZone();
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
    timeZone: tz,
  }).format(date);
}

export function getDefaultFutureDate(): Date {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow;
}

export function formatLocalDateLabel(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

/** "2:00 PM" in the given zone. Locale defaults to the browser. */
export function formatLocalTimeOfDay(isoUtc: string, timeZone?: string, locale?: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timeZone ?? getBrowserTimeZone(),
  }).format(date);
}

/** "Tuesday, Mar 9" in the given zone. Locale defaults to the browser. */
export function formatLocalDateHeading(isoUtc: string, timeZone?: string, locale?: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    timeZone: timeZone ?? getBrowserTimeZone(),
  }).format(date);
}

/** A start and end written once by Intl. On one local day the dash is tight: "2:00–3:00 PM". */
function formatRangeText(
  startUtc: string,
  endUtc: string,
  zone: string,
  options: Intl.DateTimeFormatOptions,
  locale?: string,
): string {
  const start = new Date(startUtc);
  const end = new Date(endUtc);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '';

  const range = new Intl.DateTimeFormat(locale, { ...options, timeZone: zone })
    .formatRange(start, end)
    // Intl pads the dash with thin spaces; plain spaces match every other time in the app.
    .replace(/[  ]/g, ' ');
  const isSameDay = localDateKey(startUtc, zone) === localDateKey(endUtc, zone);
  return isSameDay ? range.replace(/\s*–\s*/, '–') : range;
}

/**
 * "2:00–3:00 PM" in the given zone, the same range a session line shows. A span that crosses
 * midnight names the second day: "11:00 PM to Tuesday, Mar 9, 12:00 AM".
 */
export function formatLocalTimeSpan(
  startUtc: string,
  endUtc: string,
  timeZone?: string,
  locale?: string,
): string {
  const zone = timeZone ?? getBrowserTimeZone();
  if (localDateKey(startUtc, zone) === localDateKey(endUtc, zone)) {
    return formatRangeText(startUtc, endUtc, zone, { hour: 'numeric', minute: '2-digit' }, locale);
  }
  const start = formatLocalTimeOfDay(startUtc, zone, locale);
  const end = formatLocalTimeOfDay(endUtc, zone, locale);
  if (!start || !end) return '';
  return `${start} to ${formatLocalDateHeading(endUtc, zone, locale)}, ${end}`;
}

/**
 * "Tuesday, Mar 9, 2:00–3:00 PM" in the given zone. The range is written once, so a sentence
 * that names two sessions ("from … to …") never reads "to" twice in a row. A session that
 * crosses midnight names both days: "Monday, Mar 8, 11:30 PM – Tuesday, Mar 9, 12:30 AM".
 */
export function formatLocalSession(
  startUtc: string,
  endUtc: string,
  timeZone?: string,
  locale?: string,
): string {
  return formatRangeText(
    startUtc,
    endUtc,
    timeZone ?? getBrowserTimeZone(),
    { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' },
    locale,
  );
}

/** YYYY-MM-DD in the given zone, for grouping only. Not shown to the user. */
export function localDateKey(isoUtc: string, timeZone?: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: timeZone ?? getBrowserTimeZone(),
  }).format(date);
}

/** Display window around a clock reading. The database still decides which slots exist. */
export function previewWindowUtc(
  nowMs: number,
  dayCount: number,
): { startIso: string; endIso: string } {
  const msPerDay = 24 * 60 * 60 * 1000;
  return {
    startIso: new Date(nowMs).toISOString(),
    endIso: new Date(nowMs + dayCount * msPerDay).toISOString(),
  };
}

/** The preview window starting at the current instant. Callers stay out of the clock. */
export function currentPreviewWindowUtc(dayCount: number): { startIso: string; endIso: string } {
  return previewWindowUtc(Date.now(), dayCount);
}

export function formatTimeAgo(isoUtc: string): string {
  const thenMs = Date.parse(isoUtc);
  if (Number.isNaN(thenMs)) return '';

  const diffSec = Math.round((thenMs - Date.now()) / 1000);
  if (Math.abs(diffSec) < 45) return 'just now';

  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const absSec = Math.abs(diffSec);
  if (absSec < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
  if (absSec < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
  return rtf.format(Math.round(diffSec / 86400), 'day');
}

/** ISO-8601 timestamp for now, keeping callers outside `src/lib/time/` out of the clock. */
export function currentUtcIso(): string {
  return new Date().toISOString();
}

/** Chat message time: time of day if on the viewer's today, otherwise "Mar 9, 2:00 PM". */
export function formatChatTimestamp(
  isoUtc: string,
  nowIso?: string,
  timeZone?: string,
  locale?: string,
): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return '';

  const zone = timeZone ?? getBrowserTimeZone();
  const referenceIso = nowIso ?? new Date().toISOString();
  if (localDateKey(isoUtc, zone) === localDateKey(referenceIso, zone)) {
    return formatLocalTimeOfDay(isoUtc, zone, locale);
  }

  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: zone,
  }).format(date);
}
