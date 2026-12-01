'use client';

import { useQuery } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toProfileUserMessage } from '../error-messages';
import { profileKeys } from '../keys';

export function useUserSubjects(viewerId: string, userId: string) {
  return useQuery({
    queryKey: profileKeys.subjects(viewerId, userId),
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('user_subjects')
        .select('id, role, subject_id, subjects(id, name, normalized_name)')
        .eq('user_id', userId)
        .limit(100);
      if (error) throw new Error(toProfileUserMessage(error.message));
      return data ?? [];
    },
  });
}
