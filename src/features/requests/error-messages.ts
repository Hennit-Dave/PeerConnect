import {
  MAX_OPEN_REQUESTS,
  REQUEST_DESC_MAX,
  REQUEST_DESC_MIN,
  REQUEST_SUBJECTS_MIN,
} from './constants';

const MESSAGES: Record<string, string> = {
  request_cap_reached: `You have ${MAX_OPEN_REQUESTS} open requests, the maximum. Cancel one or wait for one to expire.`,
  no_subjects: `Pick at least ${REQUEST_SUBJECTS_MIN} subject.`,
  invalid_subject: 'One of the selected subjects is not valid. Please pick from the list again.',
  invalid_description: `Write between ${REQUEST_DESC_MIN} and ${REQUEST_DESC_MAX} characters describing what you need help with.`,
  invalid_times:
    'Check your preferred times: each end time must be after the start time and in the future.',
  not_allowed: 'You cannot post a request right now.',
};

export function toRequestUserMessage(message: string): string {
  for (const [code, text] of Object.entries(MESSAGES)) {
    if (message.includes(code)) return text;
  }
  return 'Something went wrong. Please try again.';
}
