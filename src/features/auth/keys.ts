export const authKeys = {
  session: (userId: string | null) => ['auth', 'session', userId] as const,
  currentUser: ['auth', 'current-user'] as const,
  eligibility: (userId: string) => ['auth', 'eligibility', userId] as const,
};
