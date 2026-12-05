const MESSAGES: Record<string, string> = {
  'duplicate key value violates unique constraint': 'That subject tag already exists.',
  not_allowed: 'You cannot do that right now.',
};

export function toProfileUserMessage(message: string): string {
  for (const [key, value] of Object.entries(MESSAGES)) {
    if (message.includes(key)) return value;
  }
  return 'Something went wrong. Please try again.';
}
