'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { profileKeys } from '@/features/profile/keys';
import { resolveSubject } from '@/features/profile/resolve-subject';

export function useResolveSubject(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { name: string; existingSubjectId?: string }) => resolveSubject(input),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: profileKeys.subjectSearchPrefix(userId) });
    },
  });
}
