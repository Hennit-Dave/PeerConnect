export const requestKeys = {
  all: (viewerId: string) => ['requests', viewerId] as const,
  openListPrefix: (viewerId: string) => ['requests', viewerId, 'open'] as const,
  openList: (viewerId: string, subjectNormalized?: string) =>
    ['requests', viewerId, 'open', subjectNormalized ?? ''] as const,
  ownList: (viewerId: string) => ['requests', viewerId, 'own'] as const,
  ownOpenCount: (viewerId: string) => ['requests', viewerId, 'own-open-count'] as const,
  filterSubjects: (viewerId: string) => ['requests', viewerId, 'filter-subjects'] as const,
  detail: (viewerId: string, requestId: string) =>
    ['requests', viewerId, 'detail', requestId] as const,
};
