'use client';

import { useQuery } from '@tanstack/react-query';

import { bookingKeys } from '../keys';
import { listBookableSlots } from '../queries';

export function useBookableSlots(viewerId: string, tutorId: string) {
  return useQuery({
    queryKey: bookingKeys.openSlots(viewerId, tutorId),
    queryFn: () => listBookableSlots(tutorId),
  });
}
