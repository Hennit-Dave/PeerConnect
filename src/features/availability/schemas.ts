import {
  MAX_RANGES_PER_DAY,
  MAX_RANGES_TOTAL,
  MINUTE_STEP,
  SLOT_MINUTES,
  TIME_ZONE_MAX,
} from './constants';

export const TIME_FORMAT_ERROR = 'Enter a start and end time.';
export const TIME_STEP_ERROR = 'Use 15-minute steps.';
export const END_BEFORE_START_ERROR = 'The end time must be after the start time.';
export const RANGE_TOO_SHORT_ERROR = 'Each range must be at least 60 minutes.';
export const RANGE_OVERLAP_ERROR = 'Ranges on the same day cannot overlap or touch.';
export const TOO_MANY_PER_DAY_ERROR = 'You can add up to 3 ranges on one day.';
export const TOO_MANY_RANGES_ERROR = 'You can add up to 21 ranges.';
export const TIME_ZONE_ERROR = 'Choose a valid time zone.';

export type SaveRange = {
  day_of_week: number;
  start: string;
  end: string;
};

export type RangeInput = {
  start: string;
  end: string;
};

export type DayInput = {
  dayOfWeek: number;
  isOn: boolean;
  ranges: readonly RangeInput[];
};

export type FieldError = {
  dayOfWeek: number;
  rangeIndex: number;
  field: 'start' | 'end';
  message: string;
};

export type AvailabilityValidation =
  | { ok: true; ranges: SaveRange[] }
  | { ok: false; fieldErrors: FieldError[]; formError: string | null };

type ParsedTime = { ok: true; minutes: number } | { ok: false; reason: 'format' | 'step' };

function parseTime(value: string): ParsedTime {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return { ok: false, reason: 'format' };
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return { ok: false, reason: 'format' };
  if (minutes % MINUTE_STEP !== 0) return { ok: false, reason: 'step' };
  return { ok: true, minutes: hours * 60 + minutes };
}

function timeError(reason: 'format' | 'step'): string {
  return reason === 'step' ? TIME_STEP_ERROR : TIME_FORMAT_ERROR;
}

export function validateTimeZone(timeZone: string): string | null {
  const trimmed = timeZone.trim();
  if (trimmed.length < 1 || trimmed.length > TIME_ZONE_MAX) return TIME_ZONE_ERROR;
  return null;
}

export function validateAvailability(
  timeZone: string,
  days: readonly DayInput[],
): AvailabilityValidation {
  const fieldErrors: FieldError[] = [];
  const ranges: SaveRange[] = [];
  let formError: string | null = validateTimeZone(timeZone);

  for (const day of days) {
    if (!day.isOn) continue;
    if (day.ranges.length > MAX_RANGES_PER_DAY) {
      formError = TOO_MANY_PER_DAY_ERROR;
    }

    const parsed: { index: number; start: number; end: number }[] = [];
    day.ranges.forEach((range, index) => {
      const start = parseTime(range.start);
      const end = parseTime(range.end);
      if (!start.ok) {
        fieldErrors.push({
          dayOfWeek: day.dayOfWeek,
          rangeIndex: index,
          field: 'start',
          message: timeError(start.reason),
        });
      }
      if (!end.ok) {
        fieldErrors.push({
          dayOfWeek: day.dayOfWeek,
          rangeIndex: index,
          field: 'end',
          message: timeError(end.reason),
        });
      }
      if (!start.ok || !end.ok) return;

      if (end.minutes <= start.minutes) {
        fieldErrors.push({
          dayOfWeek: day.dayOfWeek,
          rangeIndex: index,
          field: 'end',
          message: END_BEFORE_START_ERROR,
        });
        return;
      }
      if (end.minutes - start.minutes < SLOT_MINUTES) {
        fieldErrors.push({
          dayOfWeek: day.dayOfWeek,
          rangeIndex: index,
          field: 'end',
          message: RANGE_TOO_SHORT_ERROR,
        });
        return;
      }
      parsed.push({ index, start: start.minutes, end: end.minutes });
      ranges.push({
        day_of_week: day.dayOfWeek,
        start: range.start.trim(),
        end: range.end.trim(),
      });
    });

    for (let i = 0; i < parsed.length; i += 1) {
      for (let j = i + 1; j < parsed.length; j += 1) {
        const a = parsed[i];
        const b = parsed[j];
        if (a.start <= b.end && b.start <= a.end) {
          fieldErrors.push({
            dayOfWeek: day.dayOfWeek,
            rangeIndex: b.index,
            field: 'start',
            message: RANGE_OVERLAP_ERROR,
          });
        }
      }
    }
  }

  if (ranges.length > MAX_RANGES_TOTAL) {
    formError = TOO_MANY_RANGES_ERROR;
  }

  if (fieldErrors.length > 0 || formError) {
    return { ok: false, fieldErrors, formError };
  }
  return { ok: true, ranges };
}
