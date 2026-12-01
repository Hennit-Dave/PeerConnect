export const authKeys = {
  session: (userId: string | null) => ['auth', 'session', userId] as const,
  eligibility: (userId: string) => ['auth', 'eligibility', userId] as const,
};
