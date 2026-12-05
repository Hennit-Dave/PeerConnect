'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toAuthUserMessage } from '../error-messages';
import { authKeys } from '../keys';

export function useConfirmEligibility(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update({ age_eligibility_confirmed: true })
        .eq('id', userId);
      if (error) throw new Error(toAuthUserMessage(error.message));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: authKeys.eligibility(userId) });
    },
  });
}
