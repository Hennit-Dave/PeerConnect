'use client';

import { useQuery } from '@tanstack/react-query';

import { bookingKeys } from '../keys';
import { getBooking } from '../queries';

export function useBooking(viewerId: string, bookingId: string) {
  return useQuery({
    queryKey: bookingKeys.detail(viewerId, bookingId),
    queryFn: () => getBooking(bookingId, viewerId),
  });
}
