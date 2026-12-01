'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { trimOnBlur } from '@/lib/text/trim-field';

import { useManageUserSubjects } from '../hooks/use-manage-user-subjects';
import { useSubjectSearch } from '../hooks/use-subject-search';
import { useUserSubjects } from '../hooks/use-user-subjects';
import { normalizeSubjectName } from '../schemas';

import { SubjectTag } from './subject-tag';

type SubjectEditorProps = {
  userId: string;
  role: 'tutor' | 'seeking';
  title: string;
};

export function SubjectEditor({ userId, role, title }: SubjectEditorProps) {
  const list = useUserSubjects(userId, userId);
  const { addSubject, removeSubject } = useManageUserSubjects(userId);
  const [query, setQuery] = useState('');
  const search = useSubjectSearch(userId, query);

  const items =
    list.data
      ?.filter((row) => row.role === role)
      .map((row) => {
        const subject = Array.isArray(row.subjects) ? row.subjects[0] : row.subjects;
        return {
          id: row.id,
          name: subject?.name ?? 'Subject',
        };
      }) ?? [];

  async function addFromQuery(existingSubjectId?: string, name?: string) {
    const value = name ?? query;
    if (!normalizeSubjectName(value)) return;
    await addSubject.mutateAsync({
      name: value,
      role,
      existingSubjectId,
    });
    setQuery('');
  }

  if (list.isPending) {
    return <p className="text-on-surface-variant">Loading subjects…</p>;
  }

  if (list.isError) {
    return <ErrorState message={list.error.message} onRetry={() => void list.refetch()} />;
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-on-surface">{title}</h2>
      {items.length === 0 ? (
        <EmptyState message={`No ${role === 'tutor' ? 'tutor' : 'seeking'} subjects yet.`} />
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li key={item.id}>
              <SubjectTag
                name={item.name}
                role={role}
                isRemoving={removeSubject.isPending}
                onRemove={() => void removeSubject.mutateAsync(item.id)}
              />
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2">
        <Input
          label={`Add ${role === 'tutor' ? 'tutor' : 'seeking'} subject`}
          name={`${role}-subject`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onBlur={trimOnBlur(setQuery)}
          autoComplete="off"
        />
        {search.isSuccess && search.data.length > 0 ? (
          <ul className="rounded-card border border-outline-variant bg-surface-container-lowest">
            {search.data.map((subject) => (
              <li key={subject.id}>
                <button
                  type="button"
                  className="min-h-11 w-full px-3 text-left text-on-surface hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  onClick={() => void addFromQuery(subject.id, subject.name)}
                >
                  {subject.name}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <Button
          type="button"
          variant="secondary"
          isPending={addSubject.isPending}
          disabled={!normalizeSubjectName(query)}
          onClick={() => void addFromQuery()}
        >
          Add subject
        </Button>
        {addSubject.error ? (
          <p className="text-sm text-error-on-container" role="alert">
            {addSubject.error.message}
          </p>
        ) : null}
        {removeSubject.error ? (
          <p className="text-sm text-error-on-container" role="alert">
            {removeSubject.error.message}
          </p>
        ) : null}
      </div>
    </section>
  );
}
