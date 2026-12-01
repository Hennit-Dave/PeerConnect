const MESSAGES: Record<string, string> = {
  'Invalid login credentials': 'Email or password is incorrect. Try again.',
  'Email not confirmed': 'Confirm your email from the link we sent, then sign in.',
  'User already registered': 'An account with that email already exists. Sign in instead.',
  not_allowed: 'You cannot do that right now.',
};

export function toAuthUserMessage(message: string): string {
  return MESSAGES[message] ?? 'Something went wrong. Please try again.';
}
