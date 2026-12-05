'use client';

import { useMutation } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toAuthUserMessage } from '../error-messages';

type SignUpInput = {
  email: string;
  password: string;
  emailRedirectTo: string;
};

export function useSignUp() {
  return useMutation({
    mutationFn: async ({ email, password, emailRedirectTo }: SignUpInput) => {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo },
      });
      if (error) throw new Error(toAuthUserMessage(error.code ?? error.message));
      return data;
    },
  });
}
