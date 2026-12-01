'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';
import { trimField } from '@/lib/text/trim-field';

import { toProfileUserMessage } from '../error-messages';
import { profileKeys } from '../keys';

type UpdateProfileInput = {
  fullName: string;
  schoolName: string;
  bio: string;
};

export function useUpdateProfile(userId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: UpdateProfileInput) => {
      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: trimField(input.fullName),
          school_name: trimField(input.schoolName) || null,
          bio: trimField(input.bio) || null,
        })
        .eq('id', userId);
      if (error) throw new Error(toProfileUserMessage(error.message));
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: profileKeys.detail(userId, userId) });
    },
  });
}
