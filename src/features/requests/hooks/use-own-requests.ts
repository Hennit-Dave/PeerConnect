'use client';

import { useQuery } from '@tanstack/react-query';

import { requestKeys } from '../keys';
import { listOwnRequests } from '../queries';

export function useOwnRequests(viewerId: string) {
  return useQuery({
    queryKey: requestKeys.ownList(viewerId),
    queryFn: () => listOwnRequests(viewerId),
  });
}
