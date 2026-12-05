'use client';

import { useQuery } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { SUBJECT_SUGGESTION_LIMIT } from '../constants';
import { toProfileUserMessage } from '../error-messages';
import { profileKeys } from '../keys';
import { normalizeSubjectName } from '../schemas';

function escapeIlikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function useSubjectSearch(viewerId: string, query: string) {
  const normalized = normalizeSubjectName(query);

  return useQuery({
    queryKey: profileKeys.subjectSearch(viewerId, normalized),
    enabled: normalized.length >= 1,
    queryFn: async () => {
      const supabase = createClient();
      const escaped = escapeIlikePattern(normalized);
      const { data, error } = await supabase
        .from('subjects')
        .select('id, name, normalized_name')
        .ilike('normalized_name', `%${escaped}%`)
        .order('normalized_name', { ascending: true })
        .limit(SUBJECT_SUGGESTION_LIMIT);
      if (error) throw new Error(toProfileUserMessage(error.message));

      const rows = data ?? [];
      // Rank prefix matches ahead of middle-of-name matches, keeping alphabetical order within each.
      return [...rows].sort((a, b) => {
        const aStarts = a.normalized_name.startsWith(normalized) ? 0 : 1;
        const bStarts = b.normalized_name.startsWith(normalized) ? 0 : 1;
        if (aStarts !== bStarts) return aStarts - bStarts;
        return a.normalized_name.localeCompare(b.normalized_name);
      });
    },
  });
}
