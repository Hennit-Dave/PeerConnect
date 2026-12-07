'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { createClient } from '@/lib/supabase/browser';

import { toAuthUserMessage } from '../error-messages';

export function useSignOut() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: async () => {
      const supabase = createClient();
      // CS-01: tear down live subscriptions before ending the session.
      await supabase.removeAllChannels();
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(toAuthUserMessage(error.message));
    },
    onSuccess: () => {
      queryClient.clear();
      router.replace('/login');
      router.refresh();
    },
  });
}
