'use client';

import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { PageContainer } from '@/components/ui/page-container';
import { SubjectChip } from '@/components/ui/subject-chip';
import { TextLink } from '@/components/ui/text-link';
import { Textarea } from '@/components/ui/textarea';
import { SubjectCombobox } from '@/features/profile/components/subject-combobox';
import type { ResolvedSubject } from '@/features/profile/resolve-subject';
import { trimOnBlur } from '@/lib/text/trim-field';
import { localDateTimeRangeToUtc, type UtcTimeRange } from '@/lib/time/format';

import {
  MAX_OPEN_REQUESTS,
  REQUEST_DESC_MAX,
  REQUEST_DESC_MIN,
  REQUEST_SUBJECTS_MAX,
  REQUEST_SUBJECTS_MIN,
} from '../constants';
import { useCreateRequest } from '../hooks/use-create-request';
import { useOwnOpenRequestCount } from '../hooks/use-own-open-request-count';
import { useResolveSubject } from '../hooks/use-resolve-subject';
import { isCreateRequestFormValid, validateCreateRequestForm } from '../schemas';

import { PreferredTimesPicker, type LocalTimeRow } from './preferred-times-picker';

type NewRequestFormProps = {
  userId: string;
};

export function NewRequestForm({ userId }: NewRequestFormProps) {
  const openCount = useOwnOpenRequestCount(userId);
  const createRequest = useCreateRequest(userId);
  const resolveSubjectMutation = useResolveSubject(userId);

  const [description, setDescription] = useState('');
  const [hasTouchedDesc, setHasTouchedDesc] = useState(false);
  const [selectedSubjects, setSelectedSubjects] = useState<ResolvedSubject[]>([]);
  const [timeRows, setTimeRows] = useState<LocalTimeRow[]>([]);
  const [isPosted, setIsPosted] = useState(false);

  const preferredTimes: UtcTimeRange[] = timeRows.map((row) => {
    const converted = localDateTimeRangeToUtc(row.date, row.startTime, row.endTime);
    return converted ?? { start_utc: '', end_utc: '' };
  });

  const subjectIds = selectedSubjects.map((s) => s.id);
  const errors = validateCreateRequestForm({ description, subjectIds, preferredTimes });
  const isAtCap = (openCount.data ?? 0) >= MAX_OPEN_REQUESTS;
  const isBusy = createRequest.isPending || resolveSubjectMutation.isPending;
  const canSubmit = !isAtCap && !isBusy && isCreateRequestFormValid(errors);
  const existingSubjectIds = new Set(subjectIds);

  function handleSelectSubject(selection: { name: string; existingSubjectId?: string }) {
    if (selectedSubjects.length >= REQUEST_SUBJECTS_MAX) return;
    resolveSubjectMutation.mutate(selection, {
      onSuccess: (resolved) => {
        setSelectedSubjects((prev) => {
          if (prev.length >= REQUEST_SUBJECTS_MAX || prev.some((s) => s.id === resolved.id)) {
            return prev;
          }
          return [...prev, resolved];
        });
      },
    });
  }

  function handleRemoveSubject(id: string) {
    setSelectedSubjects((prev) => prev.filter((s) => s.id !== id));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasTouchedDesc(true);
    if (!canSubmit) return;

    createRequest.mutate(
      { description, subjectIds, preferredTimes },
      {
        onSuccess: () => {
          setIsPosted(true);
        },
      },
    );
  }

  function resetForm() {
    setDescription('');
    setHasTouchedDesc(false);
    setSelectedSubjects([]);
    setTimeRows([]);
    setIsPosted(false);
    createRequest.reset();
  }

  if (openCount.isPending) {
    return (
      <PageContainer>
        <p role="status" className="text-sm text-on-surface-variant">
          Loading request form…
        </p>
      </PageContainer>
    );
  }

  if (openCount.isError) {
    return (
      <PageContainer>
        <ErrorState message={openCount.error.message} onRetry={() => void openCount.refetch()} />
      </PageContainer>
    );
  }

  if (isPosted) {
    return (
      <PageContainer>
        <section className="flex flex-col gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-6 shadow-card">
          <h1 className="text-2xl font-semibold text-on-surface">Request posted</h1>
          <p className="text-on-surface">
            Request posted. Matching tutors have been notified. It stays open for 7 days.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="secondary" onClick={resetForm}>
              Post another
            </Button>
            <Link
              href="/requests"
              className="inline-flex min-h-11 items-center justify-center rounded-button border border-outline bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              See open requests
            </Link>
          </div>
        </section>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-on-surface">Post a request</h1>
        <TextLink href="/requests" weight="normal">
          Cancel
        </TextLink>
      </div>

      <section className="flex flex-col gap-5 rounded-card border border-outline-variant bg-surface-container-lowest p-6 shadow-card">
        {isAtCap ? (
          <p
            className="rounded-card bg-error-container px-4 py-3 text-sm text-error-on-container"
            role="alert"
          >
            You have {MAX_OPEN_REQUESTS} open requests, the maximum. Cancel one or wait for one to
            expire.
          </p>
        ) : null}

        <form method="post" className="flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-1">
            <Textarea
              label="What do you need help with?"
              name="description"
              value={description}
              maxLength={REQUEST_DESC_MAX}
              disabled={isAtCap || createRequest.isPending}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={(e) => {
                setHasTouchedDesc(true);
                trimOnBlur(setDescription)(e);
              }}
              aria-describedby="request-desc-hint request-desc-count"
              error={hasTouchedDesc ? errors.description : undefined}
              required
            />
            <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant">
              <p id="request-desc-hint">At least {REQUEST_DESC_MIN} characters.</p>
              <p id="request-desc-count">
                {description.length} / {REQUEST_DESC_MAX}
              </p>
            </div>
          </div>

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

          <PreferredTimesPicker
            rows={timeRows}
            rowErrors={errors.timeRowErrors}
            isDisabled={isAtCap || createRequest.isPending}
            onChange={setTimeRows}
          />

          {createRequest.error ? (
            <p className="text-sm text-error-on-container" role="alert">
              {createRequest.error.message}
            </p>
          ) : null}

          <Button type="submit" isPending={createRequest.isPending} disabled={!canSubmit}>
            Post request
          </Button>
        </form>
      </section>
    </PageContainer>
  );
}
