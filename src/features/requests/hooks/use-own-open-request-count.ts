'use client';

import { useQuery } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toRequestUserMessage } from '../error-messages';
import { requestKeys } from '../keys';

export function useOwnOpenRequestCount(userId: string) {
  return useQuery({
    queryKey: requestKeys.ownOpenCount(userId),
    queryFn: async () => {
      const supabase = createClient();
      const { count, error } = await supabase
        .from('requests')
        .select('id', { count: 'exact', head: true })
        .eq('requester_id', userId)
        .eq('status', 'open');
      if (error) throw new Error(toRequestUserMessage(error.message));
      return count ?? 0;
    },
  });
}
