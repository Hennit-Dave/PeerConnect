const MESSAGES: Record<string, string> = {
  'Invalid login credentials': 'Email or password is incorrect. Try again.',
  'Email not confirmed': 'Confirm your email from the link we sent, then sign in.',
  'User already registered': 'An account with that email already exists. Sign in instead.',
  over_email_send_rate_limit: 'Too many emails were requested. Wait a few minutes and try again.',
  'email rate limit exceeded': 'Too many emails were requested. Wait a few minutes and try again.',
  same_password: 'Choose a password you have not used before.',
  weak_password:
    'Use a password with a lowercase letter, an uppercase letter, a number, a special character and at least 8 characters.',
  user_already_exists: 'An account with that email already exists. Sign in instead.',
  'Auth session missing!': 'This reset link has expired. Request a new one.',
  not_allowed: 'You cannot do that right now.',
};

export function toAuthUserMessage(message: string): string {
  return MESSAGES[message] ?? 'Something went wrong. Please try again.';
}
