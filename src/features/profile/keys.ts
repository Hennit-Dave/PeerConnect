export const profileKeys = {
  detail: (viewerId: string, userId: string) => ['profile', 'detail', viewerId, userId] as const,
  subjects: (viewerId: string, userId: string) =>
    ['profile', 'subjects', viewerId, userId] as const,
  subjectSearchPrefix: (viewerId: string) => ['profile', 'subject-search', viewerId] as const,
  subjectSearch: (viewerId: string, query: string) =>
    ['profile', 'subject-search', viewerId, query] as const,
};
