'use client';

import { useQuery } from '@tanstack/react-query';

import { chatKeys } from '../keys';
import { fetchBookingMessages } from '../queries';

export function useBookingMessages(viewerId: string, bookingId: string) {
  return useQuery({
    queryKey: chatKeys.messages(viewerId, bookingId),
    queryFn: () => fetchBookingMessages(bookingId),
    enabled: Boolean(viewerId && bookingId),
  });
}
