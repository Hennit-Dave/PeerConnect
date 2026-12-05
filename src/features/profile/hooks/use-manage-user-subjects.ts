'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createClient } from '@/lib/supabase/browser';

import { toProfileUserMessage } from '../error-messages';
import { profileKeys } from '../keys';
import { resolveSubject } from '../resolve-subject';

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
      const resolved = await resolveSubject({
        name: input.name,
        existingSubjectId: input.existingSubjectId,
      });

      const { error } = await supabase.from('user_subjects').insert({
        user_id: userId,
        subject_id: resolved.id,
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
