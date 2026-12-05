import { trimField } from '@/lib/text/trim-field';
import { checkUtcRange, type UtcTimeRange } from '@/lib/time/format';
import type { Json } from '@/types/database.types';

import {
  REQUEST_DESC_MAX,
  REQUEST_DESC_MIN,
  REQUEST_SUBJECTS_MAX,
  REQUEST_SUBJECTS_MIN,
  REQUEST_TIMES_MAX,
} from './constants';

export type CreateRequestFormInput = {
  description: string;
  subjectIds: readonly string[];
  preferredTimes: readonly UtcTimeRange[];
};

export type CreateRequestFormErrors = {
  description?: string;
  subjectIds?: string;
  preferredTimes?: string;
  timeRowErrors: Record<number, string>;
};

export function validateRequestDescription(raw: string): string | undefined {
  const trimmed = trimField(raw);
  if (trimmed.length < REQUEST_DESC_MIN) {
    return `Write at least ${REQUEST_DESC_MIN} characters.`;
  }
  if (trimmed.length > REQUEST_DESC_MAX) {
    return `Keep your description under ${REQUEST_DESC_MAX} characters.`;
  }
  return undefined;
}

export function validateRequestSubjects(subjectIds: readonly string[]): string | undefined {
  const unique = new Set(subjectIds.filter(Boolean));
  if (unique.size < REQUEST_SUBJECTS_MIN) {
    return `Pick at least ${REQUEST_SUBJECTS_MIN} subject.`;
  }
  if (unique.size > REQUEST_SUBJECTS_MAX) {
    return `Pick at most ${REQUEST_SUBJECTS_MAX} subjects.`;
  }
  return undefined;
}

export const END_BEFORE_START_ERROR = 'End time must be after start time.';
export const START_IN_FUTURE_ERROR = 'Start time must be in the future.';

export function validatePreferredTimes(times: readonly UtcTimeRange[]): {
  formError?: string;
  rowErrors: Record<number, string>;
} {
  if (times.length > REQUEST_TIMES_MAX) {
    return {
      formError: `Add at most ${REQUEST_TIMES_MAX} preferred time ranges.`,
      rowErrors: {},
    };
  }

  const nextRowErrors: Record<number, string> = {};
  times.forEach((range, index) => {
    const status = checkUtcRange(range);
    if (status === 'end_before_start') {
      nextRowErrors[index] = END_BEFORE_START_ERROR;
    } else if (status === 'past') {
      nextRowErrors[index] = START_IN_FUTURE_ERROR;
    } else if (status === 'invalid') {
      nextRowErrors[index] = 'Choose a valid date and time range.';
    }
  });

  return { rowErrors: nextRowErrors };
}

export function validateCreateRequestForm(input: CreateRequestFormInput): CreateRequestFormErrors {
  const description = validateRequestDescription(input.description);
  const subjectIds = validateRequestSubjects(input.subjectIds);
  const { formError, rowErrors } = validatePreferredTimes(input.preferredTimes);

  return {
    description,
    subjectIds,
    preferredTimes: formError,
    timeRowErrors: rowErrors,
  };
}

export function isCreateRequestFormValid(errors: CreateRequestFormErrors): boolean {
  return (
    !errors.description &&
    !errors.subjectIds &&
    !errors.preferredTimes &&
    Object.keys(errors.timeRowErrors).length === 0
  );
}

/**
 * Typed boundary validator for `requests.preferred_times` jsonb rows read from Postgres.
 * Accepts `{ start_utc, end_utc }` (stored by `create_request`) or `{ start, end }`.
 */
export function parsePreferredTimesJson(raw: Json): UtcTimeRange[] {
  if (!Array.isArray(raw)) return [];
  const parsed: UtcTimeRange[] = [];

  for (const item of raw) {
    if (item === null || typeof item !== 'object' || Array.isArray(item)) continue;
    if (typeof item.start_utc === 'string' && typeof item.end_utc === 'string') {
      parsed.push({ start_utc: item.start_utc, end_utc: item.end_utc });
    } else if (typeof item.start === 'string' && typeof item.end === 'string') {
      parsed.push({ start_utc: item.start, end_utc: item.end });
    }
  }

  return parsed;
}
