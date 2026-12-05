'use client';

import { useQuery } from '@tanstack/react-query';

import { bookingKeys } from '../keys';
import { getBookingForRequest } from '../queries';

export function useBookingForRequest(viewerId: string, requestId: string) {
  return useQuery({
    queryKey: bookingKeys.forRequest(viewerId, requestId),
    queryFn: () => getBookingForRequest(requestId, viewerId),
  });
}
