'use client';

import { useMutation } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toAuthUserMessage } from '../error-messages';

type GoogleSignInInput = {
  redirectTo: string;
};

export function useGoogleSignIn() {
  return useMutation({
    mutationFn: async ({ redirectTo }: GoogleSignInInput) => {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo },
      });
      if (error) throw new Error(toAuthUserMessage(error.message));
      return data;
    },
  });
}
