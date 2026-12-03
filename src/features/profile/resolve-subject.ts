import { createClient } from '@/lib/supabase/browser';
import { trimField } from '@/lib/text/trim-field';

import { toProfileUserMessage } from './error-messages';
import { normalizeSubjectName } from './schemas';

export type ResolvedSubject = {
  id: string;
  name: string;
  normalizedName: string;
};

/**
 * Shared N-21 find-or-create subject path used by both profile editing and request posting (C-08).
 * Looks up `subjects.normalized_name` before inserting so near-duplicates are never created.
 */
export async function resolveSubject(input: {
  name: string;
  existingSubjectId?: string;
}): Promise<ResolvedSubject> {
  const supabase = createClient();
  const normalized = normalizeSubjectName(input.name);
  const trimmedName = trimField(input.name);

  if (input.existingSubjectId) {
    return {
      id: input.existingSubjectId,
      name: trimmedName,
      normalizedName: normalized,
    };
  }

  const { data: existing, error: searchError } = await supabase
    .from('subjects')
    .select('id, name, normalized_name')
    .eq('normalized_name', normalized)
    .maybeSingle();
  if (searchError) throw new Error(toProfileUserMessage(searchError.message));

  if (existing) {
    return {
      id: existing.id,
      name: existing.name,
      normalizedName: existing.normalized_name,
    };
  }

  const { data: created, error: createError } = await supabase
    .from('subjects')
    .insert({ name: trimmedName, normalized_name: normalized })
    .select('id, name, normalized_name')
    .single();
  if (createError) throw new Error(toProfileUserMessage(createError.message));

  return {
    id: created.id,
    name: created.name,
    normalizedName: created.normalized_name,
  };
}
