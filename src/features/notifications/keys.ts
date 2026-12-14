export const notificationKeys = {
  /** The list and the count together. Anything that marks one read refreshes both. */
  all: (viewerId: string) => ['notifications', viewerId] as const,
  list: (viewerId: string) => [...notificationKeys.all(viewerId), 'list'] as const,
  unreadCount: (viewerId: string) => [...notificationKeys.all(viewerId), 'unread-count'] as const,
};
