export const bookingKeys = {
  forRequest: (viewerId: string, requestId: string) =>
    ['bookings', viewerId, 'request', requestId] as const,
  openSlots: (viewerId: string, tutorId: string) =>
    ['bookings', viewerId, 'open-slots', tutorId] as const,
};
