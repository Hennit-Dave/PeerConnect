'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';
import { trimField } from '@/lib/text/trim-field';

import { toProfileUserMessage } from '../error-messages';
import { profileKeys } from '../keys';
import { normalizeSubjectName } from '../schemas';

type AddSubjectInput = {
  name: string;
  role: 'tutor' | 'seeking';
  existingSubjectId?: string;
};

export function useManageUserSubjects(userId: string) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: profileKeys.subjects(userId, userId) });
    void queryClient.invalidateQueries({ queryKey: profileKeys.subjectSearchPrefix(userId) });
  };

  const addSubject = useMutation({
    mutationFn: async (input: AddSubjectInput) => {
      const supabase = createClient();
      let subjectId = input.existingSubjectId;

      if (!subjectId) {
        const normalized = normalizeSubjectName(input.name);
        const { data: existing, error: searchError } = await supabase
          .from('subjects')
          .select('id')
          .eq('normalized_name', normalized)
          .maybeSingle();
        if (searchError) throw new Error(toProfileUserMessage(searchError.message));

        if (existing) {
          subjectId = existing.id;
        } else {
          const { data: created, error: createError } = await supabase
            .from('subjects')
            .insert({ name: trimField(input.name), normalized_name: normalized })
            .select('id')
            .single();
          if (createError) throw new Error(toProfileUserMessage(createError.message));
          subjectId = created.id;
        }
      }

      const { error } = await supabase.from('user_subjects').insert({
        user_id: userId,
        subject_id: subjectId,
        role: input.role,
      });
      if (error) throw new Error(toProfileUserMessage(error.message));
    },
    onSettled: invalidate,
  });

  const removeSubject = useMutation({
    mutationFn: async (userSubjectId: string) => {
      const supabase = createClient();
      const { error } = await supabase.from('user_subjects').delete().eq('id', userSubjectId);
      if (error) throw new Error(toProfileUserMessage(error.message));
    },
    onSettled: invalidate,
  });

  return { addSubject, removeSubject };
}
