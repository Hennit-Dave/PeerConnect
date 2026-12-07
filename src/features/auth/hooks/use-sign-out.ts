'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { createClient } from '@/lib/supabase/browser';

import { endSession } from '../end-session';

export function useSignOut() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => endSession(createClient()),
    onSuccess: ({ hasLeftoverChannels }) => {
      queryClient.clear();
      if (hasLeftoverChannels) {
        // A full page load closes the socket, and every channel goes with it (CS-01).
        window.location.replace('/login');
        return;
      }
      router.replace('/login');
      router.refresh();
    },
  });
}
