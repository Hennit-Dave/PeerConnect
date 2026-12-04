'use client';

import { useQuery } from '@tanstack/react-query';

import { previewWindowUtc } from '@/lib/time/format';

import { SLOT_WINDOW_DAYS } from '../constants';
import { availabilityKeys } from '../keys';
import { fetchOwnSlots } from '../queries';

export function useAvailabilitySlots(userId: string) {
  return useQuery({
    queryKey: availabilityKeys.slots(userId),
    queryFn: () => fetchOwnSlots(userId, previewWindowUtc(Date.now(), SLOT_WINDOW_DAYS)),
  });
}
