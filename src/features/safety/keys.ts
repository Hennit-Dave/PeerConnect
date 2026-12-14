export const safetyKeys = {
  /** Whether the viewer blocked this person. Being blocked by them is never asked (R-12). */
  ownBlock: (viewerId: string, personId: string) =>
    ['safety', viewerId, 'own-block', personId] as const,
};
