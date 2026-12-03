'use client';

import { useQuery } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toRequestUserMessage } from '../error-messages';
import { requestKeys } from '../keys';
import type { RequestSubjectTag } from '../queries';

type RawRow = {
  request_subjects:
    | {
        subjects:
          | { id: string; name: string; normalized_name: string }
          | { id: string; name: string; normalized_name: string }[]
          | null;
      }[]
    | null;
};

/**
 * Subjects appearing on currently visible open requests (RLS-filtered, excluding viewer's own),
 * deduplicated and sorted by display name.
 */
export function useSubjectFilterOptions(viewerId: string) {
  return useQuery({
    queryKey: requestKeys.filterSubjects(viewerId),
    queryFn: async () => {
      const supabase = createClient();
      const { data, error } = await supabase
        .from('requests')
        .select('request_subjects(subjects(id, name, normalized_name))')
        .eq('status', 'open')
        .neq('requester_id', viewerId)
        .limit(200);
      if (error) throw new Error(toRequestUserMessage(error.message));

      const byNormalized = new Map<string, RequestSubjectTag>();
      for (const row of (data ?? []) as unknown as RawRow[]) {
        for (const rs of row.request_subjects ?? []) {
          const subject = Array.isArray(rs.subjects) ? rs.subjects[0] : rs.subjects;
          if (subject && !byNormalized.has(subject.normalized_name)) {
            byNormalized.set(subject.normalized_name, {
              id: subject.id,
              name: subject.name,
              normalizedName: subject.normalized_name,
            });
          }
        }
      }

      return Array.from(byNormalized.values()).sort((a, b) => a.name.localeCompare(b.name));
    },
  });
}
