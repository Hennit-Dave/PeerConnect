export const ratingKeys = {
  /** The rating the viewer gave on one booking. The one they received is never fetched. */
  own: (viewerId: string, bookingId: string) => ['ratings', viewerId, 'own', bookingId] as const,
};
