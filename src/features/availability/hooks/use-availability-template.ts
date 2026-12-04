'use client';

import { useQuery } from '@tanstack/react-query';

import { availabilityKeys } from '../keys';
import { fetchAvailabilityTemplate } from '../queries';

export function useAvailabilityTemplate(userId: string) {
  return useQuery({
    queryKey: availabilityKeys.template(userId),
    queryFn: () => fetchAvailabilityTemplate(userId),
  });
}
