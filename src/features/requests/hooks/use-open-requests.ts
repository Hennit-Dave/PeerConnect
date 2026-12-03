'use client';

import { useInfiniteQuery } from '@tanstack/react-query';

import { REQUEST_PAGE_SIZE } from '../constants';
import { requestKeys } from '../keys';
import { listOpenRequests } from '../queries';

export function useOpenRequests(viewerId: string, subjectNormalized?: string) {
  return useInfiniteQuery({
    queryKey: requestKeys.openList(viewerId, subjectNormalized),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      listOpenRequests({
        viewerId,
        subjectNormalized,
        cursorCreatedAt: pageParam,
        limit: REQUEST_PAGE_SIZE,
      }),
    getNextPageParam: (lastPage) => {
      if (lastPage.length < REQUEST_PAGE_SIZE) return undefined;
      return lastPage[lastPage.length - 1]?.createdAt;
    },
  });
}
