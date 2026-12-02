'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { SubjectChip } from '@/components/ui/subject-chip';

import { useManageUserSubjects } from '../hooks/use-manage-user-subjects';
import { useUserSubjects } from '../hooks/use-user-subjects';
import { toSubjectItems, type SubjectItem, type SubjectRole } from '../subjects';

import { SubjectCombobox } from './subject-combobox';

const ROLE_OPTIONS: readonly { value: SubjectRole; label: string }[] = [
  { value: 'tutor', label: 'I can tutor' },
  { value: 'seeking', label: 'I need help with' },
];

type SubjectChipGroupProps = {
  heading: string;
  tone: SubjectRole;
  items: readonly SubjectItem[];
  removingId?: string;
  onRemove: (id: string) => void;
};

function SubjectChipGroup({ heading, tone, items, removingId, onRemove }: SubjectChipGroupProps) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-on-surface-variant">{heading}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-on-surface-variant">No subjects yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li key={item.id}>
              <SubjectChip
                name={item.name}
                tone={tone}
                removeLabel={`Remove ${item.name} from ${heading}`}
                isRemoving={removingId === item.id}
                onRemove={() => onRemove(item.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type SubjectEditorProps = {
  userId: string;
};

export function SubjectEditor({ userId }: SubjectEditorProps) {
  const list = useUserSubjects(userId, userId);
  const { addSubject, removeSubject } = useManageUserSubjects(userId);
  const [role, setRole] = useState<SubjectRole>('tutor');
  const [lastAdd, setLastAdd] = useState<{
    name: string;
    role: SubjectRole;
    existingSubjectId?: string;
  } | null>(null);
  const [lastRemoveId, setLastRemoveId] = useState<string | null>(null);

  const tutorItems = toSubjectItems(list.data, 'tutor');
  const seekingItems = toSubjectItems(list.data, 'seeking');
  const activeItems = role === 'tutor' ? tutorItems : seekingItems;
  const existingSubjectIds = new Set(activeItems.map((item) => item.subjectId));
  const removingId = removeSubject.isPending ? removeSubject.variables : undefined;

  function handleAdd(selection: { name: string; existingSubjectId?: string }) {
    const payload = { ...selection, role };
    setLastAdd(payload);
    addSubject.mutate(payload);
  }

  function handleRemove(id: string) {
    setLastRemoveId(id);
    removeSubject.mutate(id);
  }

  return (
    <section className="flex flex-col gap-5 rounded-card border border-outline-variant bg-surface-container-lowest p-6 shadow-card">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-on-surface">Subjects</h2>
        <p className="text-sm text-on-surface-variant">Subjects save as you add or remove them.</p>
      </div>

      {list.isPending ? (
        <p role="status" className="text-sm text-on-surface-variant">
          Loading subjects…
        </p>
      ) : list.isError ? (
        <ErrorState message={list.error.message} onRetry={() => void list.refetch()} />
      ) : (
        <>
          <SegmentedControl
            name="subject-role"
            label="Subject role"
            options={ROLE_OPTIONS}
            value={role}
            onChange={setRole}
          />

          <SubjectCombobox
            userId={userId}
            roleLabel={role === 'tutor' ? 'Can tutor' : 'Needs help with'}
            existingSubjectIds={existingSubjectIds}
            isPending={addSubject.isPending}
            onSelect={handleAdd}
          />

          {addSubject.error ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-card bg-error-container px-3 py-2 text-sm text-error-on-container">
              <p role="alert">{addSubject.error.message}</p>
              {lastAdd ? (
                <Button type="button" variant="outline" onClick={() => addSubject.mutate(lastAdd)}>
                  Try again
                </Button>
              ) : null}
            </div>
          ) : null}

          {removeSubject.error ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-card bg-error-container px-3 py-2 text-sm text-error-on-container">
              <p role="alert">{removeSubject.error.message}</p>
              {lastRemoveId ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => removeSubject.mutate(lastRemoveId)}
                >
                  Try again
                </Button>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-5">
            <SubjectChipGroup
              heading="Can tutor"
              tone="tutor"
              items={tutorItems}
              removingId={removingId}
              onRemove={handleRemove}
            />
            <SubjectChipGroup
              heading="Needs help with"
              tone="seeking"
              items={seekingItems}
              removingId={removingId}
              onRemove={handleRemove}
            />
          </div>
        </>
      )}
    </section>
  );
}
