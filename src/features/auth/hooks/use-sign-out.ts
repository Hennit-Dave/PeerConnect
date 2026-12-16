'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { createClient } from '@/lib/supabase/browser';
import { useSectionOpenStore } from '@/stores/section-open-store';

import { endSession } from '../end-session';

export function useSignOut() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => endSession(createClient()),
    onSuccess: ({ hasLeftoverChannels }) => {
      queryClient.clear();
      // CS-01: every Zustand store starts fresh for the next person on this device.
      useSectionOpenStore.getState().reset();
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
