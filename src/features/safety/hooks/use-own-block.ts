'use client';

import { useQuery } from '@tanstack/react-query';

import { safetyKeys } from '../keys';
import { getOwnBlock } from '../queries';

export function useOwnBlock(viewerId: string, personId: string) {
  return useQuery({
    queryKey: safetyKeys.ownBlock(viewerId, personId),
    queryFn: () => getOwnBlock(viewerId, personId),
  });
}
