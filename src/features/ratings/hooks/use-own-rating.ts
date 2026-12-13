'use client';

import { useQuery } from '@tanstack/react-query';

import { ratingKeys } from '../keys';
import { getOwnRating } from '../queries';

export function useOwnRating(viewerId: string, bookingId: string) {
  return useQuery({
    queryKey: ratingKeys.own(viewerId, bookingId),
    queryFn: () => getOwnRating(bookingId, viewerId),
  });
}
