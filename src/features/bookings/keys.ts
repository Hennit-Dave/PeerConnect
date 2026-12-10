export const bookingKeys = {
  forRequest: (viewerId: string, requestId: string) =>
    ['bookings', viewerId, 'request', requestId] as const,
  detail: (viewerId: string, bookingId: string) =>
    ['bookings', viewerId, 'detail', bookingId] as const,
  zones: (viewerId: string, bookingId: string) =>
    ['bookings', viewerId, 'zones', bookingId] as const,
  openSlots: (viewerId: string, tutorId: string) =>
    ['bookings', viewerId, 'open-slots', tutorId] as const,
  /** Both sections of `/bookings` (R-11). Every booking mutation refreshes it. */
  sessions: (viewerId: string) => ['bookings', viewerId, 'sessions'] as const,
};
