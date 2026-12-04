'use client';

import { useQuery } from '@tanstack/react-query';

import { currentPreviewWindowUtc } from '@/lib/time/format';
import { SLOT_WINDOW_DAYS } from '@/lib/time/slot-window';

import { availabilityKeys } from '../keys';
import { fetchOwnSlots } from '../queries';

export function useAvailabilitySlots(userId: string) {
  return useQuery({
    queryKey: availabilityKeys.slots(userId),
    queryFn: () => fetchOwnSlots(userId, currentPreviewWindowUtc(SLOT_WINDOW_DAYS)),
  });
}
