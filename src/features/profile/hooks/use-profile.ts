'use client';

import { useQuery } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toProfileUserMessage } from '../error-messages';
import { profileKeys } from '../keys';

export function useProfile(viewerId: string, userId: string) {
  return useQuery({
    queryKey: profileKeys.detail(viewerId, userId),
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, school_name, bio, avg_rating, rating_count')
        .eq('id', userId)
        .maybeSingle();
      if (error) throw new Error(toProfileUserMessage(error.message));
      return data;
    },
  });
}
