'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toAuthUserMessage } from '../error-messages';
import { authKeys } from '../keys';

type UpdatePasswordInput = {
  password: string;
};

export function useUpdatePassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ password }: UpdatePasswordInput) => {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw new Error(toAuthUserMessage(error.code ?? error.message));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: authKeys.currentUser });
    },
  });
}
