const MESSAGES: Record<string, string> = {
  invalid_timezone: 'Choose a valid time zone and save again.',
  invalid_ranges: 'Check your hours and save again.',
  not_allowed: 'You cannot save availability right now.',
};

export function toAvailabilityUserMessage(message: string): string {
  for (const [code, text] of Object.entries(MESSAGES)) {
    if (message.includes(code)) return text;
  }
  return 'Something went wrong. Please try again.';
}
