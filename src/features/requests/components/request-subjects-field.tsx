'use client';

import type { Dispatch, SetStateAction } from 'react';

import { SubjectChip } from '@/components/ui/subject-chip';
import { SubjectCombobox } from '@/features/profile/components/subject-combobox';
import type { ResolvedSubject } from '@/features/profile/resolve-subject';

import { REQUEST_SUBJECTS_MAX, REQUEST_SUBJECTS_MIN } from '../constants';
import { useResolveSubject } from '../hooks/use-resolve-subject';

type RequestSubjectsFieldProps = {
  userId: string;
  selectedSubjects: readonly ResolvedSubject[];
  isAtCap: boolean;
  onChange: Dispatch<SetStateAction<ResolvedSubject[]>>;
};

export function RequestSubjectsField({
  userId,
  selectedSubjects,
  isAtCap,
  onChange,
}: RequestSubjectsFieldProps) {
  const resolveSubjectMutation = useResolveSubject(userId);
  const existingSubjectIds = new Set(selectedSubjects.map((s) => s.id));

  function handleSelectSubject(selection: { name: string; existingSubjectId?: string }) {
    if (selectedSubjects.length >= REQUEST_SUBJECTS_MAX) return;
    resolveSubjectMutation.mutate(selection, {
      onSuccess: (resolved) => {
        onChange((prev) => {
          if (prev.length >= REQUEST_SUBJECTS_MAX || prev.some((s) => s.id === resolved.id)) {
            return prev;
          }
          return [...prev, resolved];
        });
      },
    });
  }

  function handleRemoveSubject(id: string) {
    onChange((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-on-surface-variant">
          {REQUEST_SUBJECTS_MIN} to {REQUEST_SUBJECTS_MAX} subjects
        </span>
        <span id="subject-count" className="text-xs font-semibold text-on-surface-variant">
          {selectedSubjects.length} of {REQUEST_SUBJECTS_MAX}
        </span>
      </div>
      <SubjectCombobox
        userId={userId}
        roleLabel="this request"
        label="Subjects"
        existingSubjectIds={existingSubjectIds}
        isPending={resolveSubjectMutation.isPending}
        isDisabled={isAtCap || selectedSubjects.length >= REQUEST_SUBJECTS_MAX}
        onSelect={handleSelectSubject}
      />
      {resolveSubjectMutation.error ? (
        <p className="text-sm text-error-on-container" role="alert">
          {resolveSubjectMutation.error.message}
        </p>
      ) : null}
      {selectedSubjects.length > 0 ? (
        <ul className="flex flex-wrap gap-2 pt-1">
          {selectedSubjects.map((subject) => (
            <li key={subject.id}>
              <SubjectChip
                name={subject.name}
                tone="neutral"
                removeLabel={`Remove ${subject.name}`}
                onRemove={() => handleRemoveSubject(subject.id)}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
