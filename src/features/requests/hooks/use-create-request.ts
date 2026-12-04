'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';
import { trimField } from '@/lib/text/trim-field';
import type { UtcTimeRange } from '@/lib/time/format';

import { toRequestUserMessage } from '../error-messages';
import { requestKeys } from '../keys';

export type CreateRequestPayload = {
  description: string;
  subjectIds: string[];
  preferredTimes: UtcTimeRange[];
};

export function useCreateRequest(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateRequestPayload): Promise<string> => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('create_request', {
        description: trimField(input.description),
        preferred_times: input.preferredTimes,
        subject_ids: input.subjectIds,
      });
      if (error) throw new Error(toRequestUserMessage(error.message));
      if (typeof data !== 'string' || data.length === 0) {
        throw new Error('Something went wrong. Please try again.');
      }
      return data;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: requestKeys.all(userId) });
    },
  });
}
