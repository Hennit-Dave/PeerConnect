import { trimField } from '@/lib/text/trim-field';
import { checkUtcRange, type UtcTimeRange } from '@/lib/time/format';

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

export function validatePreferredTimes(times: readonly UtcTimeRange[]): {
  formError?: string;
  rowErrors: Record<number, string>;
} {
  const rowErrors: Record<number, string> = {};
  if (times.length > REQUEST_TIMES_MAX) {
    return {
      formError: `Add at most ${REQUEST_TIMES_MAX} preferred time ranges.`,
      rowErrors,
    };
  }

  times.forEach((range, index) => {
    const status = checkUtcRange(range);
    if (status === 'end_before_start') {
      rowErrors[index] = 'End time must be after start time.';
    } else if (status === 'past') {
      rowErrors[index] = 'Start time must be in the future.';
    } else if (status === 'invalid') {
      rowErrors[index] = 'Choose a valid date and time range.';
    }
  });

  return { rowErrors };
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
