'use client';

import { useMutation } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toAuthUserMessage } from '../error-messages';

type SignInInput = {
  email: string;
  password: string;
};

export function useSignIn() {
  return useMutation({
    mutationFn: async ({ email, password }: SignInInput) => {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(toAuthUserMessage(error.message));
      return data;
    },
  });
}
