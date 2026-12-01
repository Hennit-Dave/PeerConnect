'use client';

import { useQuery } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { SUBJECT_SUGGESTION_LIMIT } from '../constants';
import { toProfileUserMessage } from '../error-messages';
import { profileKeys } from '../keys';
import { normalizeSubjectName } from '../schemas';

export function useSubjectSearch(viewerId: string, query: string) {
  const normalized = normalizeSubjectName(query);

  return useQuery({
    queryKey: profileKeys.subjectSearch(viewerId, normalized),
    enabled: normalized.length >= 1,
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('subjects')
        .select('id, name, normalized_name')
        .ilike('normalized_name', `${normalized}%`)
        .order('normalized_name', { ascending: true })
        .limit(SUBJECT_SUGGESTION_LIMIT);
      if (error) throw new Error(toProfileUserMessage(error.message));
      return data ?? [];
    },
  });
}
