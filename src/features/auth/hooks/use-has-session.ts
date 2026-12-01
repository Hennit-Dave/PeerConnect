'use client';

import { useQuery } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toAuthUserMessage } from '../error-messages';
import { authKeys } from '../keys';

/**
 * Whether a validated session exists, for the set-new-password view. `getUser()` asks
 * Supabase, it never trusts the cookie (SEC-01). No session is an answer (`false`), not an
 * error: it means the reset link expired or was already used.
 */
export function useHasSession() {
  return useQuery({
    queryKey: authKeys.currentUser,
    retry: false,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase.auth.getUser();
      if (error) {
        if (error.name === 'AuthSessionMissingError') return false;
        throw new Error(toAuthUserMessage(error.message));
      }
      return Boolean(data.user);
    },
  });
}
