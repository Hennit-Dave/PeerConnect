'use client';

import { useQuery } from '@tanstack/react-query';

import { bookingKeys } from '../keys';
import { getBookingZones } from '../queries';

export function useBookingZones(viewerId: string, bookingId: string) {
  return useQuery({
    queryKey: bookingKeys.zones(viewerId, bookingId),
    queryFn: () => getBookingZones(bookingId),
  });
}
