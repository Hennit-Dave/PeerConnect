export const callKeys = {
  access: (viewerId: string, bookingId: string) => ['call', viewerId, 'access', bookingId] as const,
};
