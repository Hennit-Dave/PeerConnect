import { ErrorState } from '@/components/ui/error-state';
import { SubjectChip } from '@/components/ui/subject-chip';
import { TextLink } from '@/components/ui/text-link';

import type { SubjectItem, SubjectRole } from '../subjects';

type SubjectGroupProps = {
  heading: string;
  tone: SubjectRole;
  items: readonly SubjectItem[];
  isOwn: boolean;
  emptyPrompt: string;
  emptyLinkLabel: string;
};

function SubjectGroup({
  heading,
  tone,
  items,
  isOwn,
  emptyPrompt,
  emptyLinkLabel,
}: SubjectGroupProps) {
  if (items.length === 0 && !isOwn) return null;

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-on-surface-variant">{heading}</h3>
      {items.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li key={item.id}>
              <SubjectChip name={item.name} tone={tone} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-start gap-1">
          <p className="text-sm text-on-surface-variant">{emptyPrompt}</p>
          <TextLink href="/profile/edit" className="text-sm">
            {emptyLinkLabel}
          </TextLink>
        </div>
      )}
    </div>
  );
}

type ProfileSubjectsCardProps = {
  tutorSubjects: readonly SubjectItem[];
  seekingSubjects: readonly SubjectItem[];
  isOwn: boolean;
  errorMessage?: string;
  onRetry: () => void;
};

export function ProfileSubjectsCard({
  tutorSubjects,
  seekingSubjects,
  isOwn,
  errorMessage,
  onRetry,
}: ProfileSubjectsCardProps) {
  const hasAny = tutorSubjects.length > 0 || seekingSubjects.length > 0;

  return (
    <section className="flex flex-col gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-6 shadow-card">
      <h2 className="text-lg font-semibold text-on-surface">Subjects</h2>
      {errorMessage ? (
        <ErrorState message={errorMessage} onRetry={onRetry} />
      ) : !isOwn && !hasAny ? (
        <p className="text-sm text-on-surface-variant">No subjects yet.</p>
      ) : (
        <div className="flex flex-col gap-5">
          <SubjectGroup
            heading="Can tutor"
            tone="tutor"
            items={tutorSubjects}
            isOwn={isOwn}
            emptyPrompt="Share subjects you feel ready to help peers with."
            emptyLinkLabel="Add subjects you can tutor"
          />
          <SubjectGroup
            heading="Needs help with"
            tone="seeking"
            items={seekingSubjects}
            isOwn={isOwn}
            emptyPrompt="List subjects where you would like peer support."
            emptyLinkLabel="Add subjects you need help with"
          />
        </div>
      )}
    </section>
  );
}
