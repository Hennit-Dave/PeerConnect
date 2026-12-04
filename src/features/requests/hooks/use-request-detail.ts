'use client';

import { useQuery } from '@tanstack/react-query';

import { requestKeys } from '../keys';
import { getRequestDetail } from '../queries';

export function useRequestDetail(viewerId: string, requestId: string) {
  return useQuery({
    queryKey: requestKeys.detail(viewerId, requestId),
    queryFn: () => getRequestDetail({ requestId, viewerId }),
  });
}
