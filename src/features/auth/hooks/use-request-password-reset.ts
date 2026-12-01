'use client';

import { useMutation } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toAuthUserMessage } from '../error-messages';

type RequestPasswordResetInput = {
  email: string;
  redirectTo: string;
};

/**
 * Supabase answers the same way whether or not the email has an account, so the caller can
 * show one message for every success and never reveal who is registered.
 */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: async ({ email, redirectTo }: RequestPasswordResetInput) => {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw new Error(toAuthUserMessage(error.code ?? error.message));
    },
  });
}
