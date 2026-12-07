import { SubjectChip } from '@/components/ui/subject-chip';

import type { RequestSubjectTag } from '../queries';

type RequestTopicProps = {
  subjects: readonly RequestSubjectTag[];
  description: string;
};

/** What a request is about. Both parts are plain text (SEC-11). */
export function RequestTopic({ subjects, description }: RequestTopicProps) {
  return (
    <>
      {subjects.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Request subjects">
          {subjects.map((subject) => (
            <li key={subject.id}>
              <SubjectChip name={subject.name} tone="neutral" />
            </li>
          ))}
        </ul>
      ) : null}
      <p className="whitespace-pre-wrap break-words text-base text-on-surface">{description}</p>
    </>
  );
}
