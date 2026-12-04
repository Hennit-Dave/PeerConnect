'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { availabilityKeys } from '../keys';
import { saveAvailability } from '../queries';
import type { SaveRange } from '../schemas';

type SaveAvailabilityInput = {
  timeZone: string;
  ranges: readonly SaveRange[];
};

export function useSaveAvailability(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SaveAvailabilityInput) => saveAvailability(input.timeZone, input.ranges),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: availabilityKeys.all(userId) });
    },
  });
}
