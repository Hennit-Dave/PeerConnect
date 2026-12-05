'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { PageContainer } from '@/components/ui/page-container';
import { TextLink } from '@/components/ui/text-link';
import { Textarea } from '@/components/ui/textarea';
import type { ResolvedSubject } from '@/features/profile/resolve-subject';
import { trimOnBlur } from '@/lib/text/trim-field';
import { localDateTimeRangeToUtc, type UtcTimeRange } from '@/lib/time/format';

import { MAX_OPEN_REQUESTS, REQUEST_DESC_MAX, REQUEST_DESC_MIN } from '../constants';
import { useCreateRequest } from '../hooks/use-create-request';
import { useOwnOpenRequestCount } from '../hooks/use-own-open-request-count';
import { isCreateRequestFormValid, validateCreateRequestForm } from '../schemas';

import { PreferredTimesPicker, type LocalTimeRow } from './preferred-times-picker';
import { RequestPostedPanel } from './request-posted-panel';
import { RequestSubjectsField } from './request-subjects-field';

type NewRequestFormProps = {
  userId: string;
};

export function NewRequestForm({ userId }: NewRequestFormProps) {
  const openCount = useOwnOpenRequestCount(userId);
  const createRequest = useCreateRequest(userId);

  const [description, setDescription] = useState('');
  const [hasTouchedDesc, setHasTouchedDesc] = useState(false);
  const [selectedSubjects, setSelectedSubjects] = useState<ResolvedSubject[]>([]);
  const [timeRows, setTimeRows] = useState<LocalTimeRow[]>([]);
  const [postedRequestId, setPostedRequestId] = useState<string | null>(null);

  const preferredTimes: UtcTimeRange[] = timeRows.map(
    (row) =>
      localDateTimeRangeToUtc(row.date, row.startTime, row.endTime) ?? {
        start_utc: '',
        end_utc: '',
      },
  );
  const subjectIds = selectedSubjects.map((s) => s.id);
  const errors = validateCreateRequestForm({ description, subjectIds, preferredTimes });
  const isAtCap = (openCount.data ?? 0) >= MAX_OPEN_REQUESTS;
  const canSubmit = !isAtCap && !createRequest.isPending && isCreateRequestFormValid(errors);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setHasTouchedDesc(true);
    if (!canSubmit) return;

    createRequest.mutate(
      { description, subjectIds, preferredTimes },
      { onSuccess: (newId) => setPostedRequestId(newId) },
    );
  }

  function resetForm() {
    setDescription('');
    setHasTouchedDesc(false);
    setSelectedSubjects([]);
    setTimeRows([]);
    setPostedRequestId(null);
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

  if (postedRequestId) {
    return <RequestPostedPanel requestId={postedRequestId} onPostAnother={resetForm} />;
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

          <RequestSubjectsField
            userId={userId}
            selectedSubjects={selectedSubjects}
            isAtCap={isAtCap}
            onChange={setSelectedSubjects}
          />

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
