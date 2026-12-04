export const availabilityKeys = {
  all: (userId: string) => ['availability', userId] as const,
  template: (userId: string) => ['availability', userId, 'template'] as const,
  slots: (userId: string) => ['availability', userId, 'slots'] as const,
};
