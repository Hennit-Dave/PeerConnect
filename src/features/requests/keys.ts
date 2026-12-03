export const requestKeys = {
  all: (viewerId: string) => ['requests', viewerId] as const,
  openList: (viewerId: string, subjectNormalized?: string) =>
    ['requests', viewerId, 'open', subjectNormalized ?? ''] as const,
  ownOpenCount: (viewerId: string) => ['requests', viewerId, 'own-open-count'] as const,
  filterSubjects: (viewerId: string) => ['requests', viewerId, 'filter-subjects'] as const,
};
