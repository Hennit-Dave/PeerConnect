'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { CANCEL_ALREADY_CLAIMED_MESSAGE, toCancelRequestUserMessage } from '../error-messages';
import { requestKeys } from '../keys';

export function useCancelRequest(viewerId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (requestId: string): Promise<string> => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('requests')
        .update({ status: 'cancelled' })
        .eq('id', requestId)
        .eq('requester_id', viewerId)
        .eq('status', 'open')
        .select('id');

      if (error) throw new Error(toCancelRequestUserMessage(error.message));
      const first = data?.[0];
      if (!first) {
        throw new Error(CANCEL_ALREADY_CLAIMED_MESSAGE);
      }
      return first.id;
    },
    // CS-03: no optimistic update; refresh open list, own list, own count, and detail.
    onSettled: (_data, _error, requestId) => {
      void queryClient.invalidateQueries({ queryKey: requestKeys.openListPrefix(viewerId) });
      void queryClient.invalidateQueries({ queryKey: requestKeys.ownList(viewerId) });
      void queryClient.invalidateQueries({ queryKey: requestKeys.ownOpenCount(viewerId) });
      void queryClient.invalidateQueries({ queryKey: requestKeys.detail(viewerId, requestId) });
    },
  });
}
