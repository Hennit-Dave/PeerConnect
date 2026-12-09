export const chatKeys = {
  all: (viewerId: string) => ['chat', viewerId] as const,
  list: (viewerId: string) => [...chatKeys.all(viewerId), 'list'] as const,
  messages: (viewerId: string, bookingId: string) =>
    [...chatKeys.all(viewerId), 'messages', bookingId] as const,
};
