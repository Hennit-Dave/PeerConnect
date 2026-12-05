import {
  MAX_OPEN_REQUESTS,
  REQUEST_DESC_MAX,
  REQUEST_DESC_MIN,
  REQUEST_SUBJECTS_MIN,
} from './constants';

const CREATE_OR_QUERY_MESSAGES: Record<string, string> = {
  request_cap_reached: `You have ${MAX_OPEN_REQUESTS} open requests, the maximum. Cancel one or wait for one to expire.`,
  no_subjects: `Pick at least ${REQUEST_SUBJECTS_MIN} subject.`,
  invalid_subject: 'One of the selected subjects is not valid. Please pick from the list again.',
  invalid_description: `Write between ${REQUEST_DESC_MIN} and ${REQUEST_DESC_MAX} characters describing what you need help with.`,
  invalid_times:
    'Check your preferred times: each end time must be after the start time and in the future.',
  not_allowed: 'You cannot post a request right now.',
};

export function toRequestUserMessage(message: string): string {
  for (const [code, text] of Object.entries(CREATE_OR_QUERY_MESSAGES)) {
    if (message.includes(code)) return text;
  }
  return 'Something went wrong. Please try again.';
}

export const REQUEST_UNAVAILABLE_MESSAGE = "This request isn't available.";
export const CANCEL_ALREADY_CLAIMED_MESSAGE =
  "This request was claimed before you cancelled. It can't be cancelled here.";

export class ClaimRequestError extends Error {
  readonly isMapped: boolean;
  readonly canRetry: boolean;

  constructor(userMessage: string, options: { isMapped: boolean; canRetry: boolean }) {
    super(userMessage);
    this.name = 'ClaimRequestError';
    this.isMapped = options.isMapped;
    this.canRetry = options.canRetry;
  }
}

/**
 * Maps `claim_request` RPC error codes to plain-language messages (PRD §6, N-07, SEC-06, DS-14).
 * `blocked`, `not_found`, `own_request`, and `not_allowed` deliberately share one message so
 * a viewer never learns whether a block or suspension exists.
 */
export function toClaimRequestError(rawMessage: string): ClaimRequestError {
  if (rawMessage.includes('already_claimed')) {
    return new ClaimRequestError('Someone else claimed this request first.', {
      isMapped: true,
      canRetry: false,
    });
  }
  if (rawMessage.includes('expired')) {
    return new ClaimRequestError('This request has expired.', {
      isMapped: true,
      canRetry: false,
    });
  }
  if (
    rawMessage.includes('blocked') ||
    rawMessage.includes('not_found') ||
    rawMessage.includes('own_request') ||
    rawMessage.includes('not_allowed')
  ) {
    return new ClaimRequestError(REQUEST_UNAVAILABLE_MESSAGE, {
      isMapped: true,
      canRetry: false,
    });
  }
  return new ClaimRequestError('Could not claim this request right now. Please try again.', {
    isMapped: false,
    canRetry: true,
  });
}

export function toCancelRequestUserMessage(rawMessage: string): string {
  if (rawMessage.includes('not_allowed')) {
    return 'You cannot cancel this request right now.';
  }
  return 'Could not cancel this request right now. Please try again.';
}
