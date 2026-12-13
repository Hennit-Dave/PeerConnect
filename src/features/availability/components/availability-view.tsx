'use client';

import { useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { PageContainer } from '@/components/ui/page-container';
import { getBrowserTimeZone } from '@/lib/time/format';
import { formatTimeZoneName, formatTimeZonePair } from '@/lib/time/zone-name';

import { MAX_RANGES_PER_DAY } from '../constants';
import { draftFromTemplate, nextRange, type DayDraft, type EditorDraft } from '../draft';
import { useAvailabilitySlots } from '../hooks/use-availability-slots';
import { useAvailabilityTemplate } from '../hooks/use-availability-template';
import { useSaveAvailability } from '../hooks/use-save-availability';
import { validateAvailability, type FieldError } from '../schemas';
import { SaveControls } from './save-controls';
import { SlotPreview } from './slot-preview';
import { WeekdayRow } from './weekday-row';

type AvailabilityViewProps = {
  userId: string;
};

let nextRangeId = 0;

function makeId(): string {
  nextRangeId += 1;
  return `range-${nextRangeId}`;
}

export function AvailabilityView({ userId }: AvailabilityViewProps) {
  const template = useAvailabilityTemplate(userId);
  const slots = useAvailabilitySlots(userId);
  const save = useSaveAvailability(userId);
  const [draft, setDraft] = useState<EditorDraft | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldError[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const saveButtonRef = useRef<HTMLButtonElement>(null);
  const timeZoneLineRef = useRef<HTMLParagraphElement>(null);

  function editDraft(update: (current: EditorDraft) => EditorDraft) {
    setDraft((current) => (current ? update(current) : current));
    setFieldErrors([]);
    setFormError(null);
    setSavedCount(null);
  }

  function updateDay(dayOfWeek: number, update: (day: DayDraft) => DayDraft) {
    editDraft((current) => ({
      ...current,
      days: current.days.map((day) => (day.dayOfWeek === dayOfWeek ? update(day) : day)),
    }));
  }

  function switchTimeZone(timeZone: string) {
    // The notice and its button leave the page, so move focus to the line that changed.
    flushSync(() => editDraft((current) => ({ ...current, timeZone })));
    timeZoneLineRef.current?.focus();
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || save.isPending) return;
    const form = event.currentTarget;
    const result = validateAvailability(draft.timeZone, draft.days);
    if (!result.ok) {
      // Render the errors now, so the invalid field is marked before we look for it.
      flushSync(() => {
        setFieldErrors(result.fieldErrors);
        setFormError(result.formError);
        setSavedCount(null);
      });
      const invalidField = form.querySelector<HTMLElement>('[aria-invalid="true"]');
      (invalidField ?? saveButtonRef.current)?.focus();
      return;
    }
    setFieldErrors([]);
    setFormError(null);
    setSavedCount(null);
    // Enter in a time field also submits, and the fields are disabled while saving.
    saveButtonRef.current?.focus();
    save.mutate(
      { timeZone: draft.timeZone, ranges: result.ranges },
      { onSuccess: (count) => setSavedCount(count) },
    );
  }

  if (template.isPending) {
    return (
      <PageContainer>
        <AvailabilityHeader />
        <p className="text-sm text-on-surface-variant" aria-busy="true">
          Loading your hours…
        </p>
      </PageContainer>
    );
  }

  if (template.isError || !template.data) {
    return (
      <PageContainer>
        <AvailabilityHeader />
        <ErrorState
          message={
            template.error instanceof Error
              ? template.error.message
              : 'Could not load your hours right now.'
          }
          onRetry={() => {
            void template.refetch();
          }}
        />
      </PageContainer>
    );
  }

  if (draft === null) {
    setDraft(draftFromTemplate(template.data, getBrowserTimeZone(), makeId));
  }

  if (!draft) {
    return (
      <PageContainer>
        <AvailabilityHeader />
        <p className="text-sm text-on-surface-variant" aria-busy="true">
          Loading your hours…
        </p>
      </PageContainer>
    );
  }

  const browserZone = getBrowserTimeZone();
  const savedZone = template.data.timeZone;
  const showZoneNotice = savedZone !== null && draft.timeZone !== browserZone;
  const [savedName, browserName] = formatTimeZonePair(savedZone ?? browserZone, browserZone);

  return (
    <PageContainer>
      <AvailabilityHeader />
      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <p
          ref={timeZoneLineRef}
          tabIndex={-1}
          className="text-sm text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Times are in {formatTimeZoneName(draft.timeZone)}.
        </p>
        {showZoneNotice ? (
          <div className="flex flex-col items-start gap-2 rounded-card bg-surface-container-low p-3">
            <p className="text-sm text-on-surface">
              These hours were saved in {savedName}. Your browser is set to {browserName}.
            </p>
            <Button type="button" variant="secondary" onClick={() => switchTimeZone(browserZone)}>
              Use {browserName} instead
            </Button>
          </div>
        ) : null}
        {draft.days.every((day) => !day.isOn) ? (
          <p className="text-sm text-on-surface-variant">
            Every day is off until you add hours and save.
          </p>
        ) : null}
        <ul className="flex flex-col gap-3">
          {draft.days.map((day) => (
            <WeekdayRow
              key={day.dayOfWeek}
              label={day.label}
              dayOfWeek={day.dayOfWeek}
              isOn={day.isOn}
              ranges={day.ranges}
              fieldErrors={fieldErrors}
              isDisabled={save.isPending}
              onToggle={() =>
                updateDay(day.dayOfWeek, (current) => {
                  if (current.isOn) return { ...current, isOn: false };
                  const ranges =
                    current.ranges.length > 0
                      ? current.ranges
                      : [{ id: makeId(), ...nextRange([]) }];
                  return { ...current, isOn: true, ranges };
                })
              }
              onChangeRange={(id, patch) =>
                updateDay(day.dayOfWeek, (current) => ({
                  ...current,
                  ranges: current.ranges.map((range) =>
                    range.id === id ? { ...range, ...patch } : range,
                  ),
                }))
              }
              onAdd={() =>
                updateDay(day.dayOfWeek, (current) => {
                  if (current.ranges.length >= MAX_RANGES_PER_DAY) return current;
                  return {
                    ...current,
                    ranges: [...current.ranges, { id: makeId(), ...nextRange(current.ranges) }],
                  };
                })
              }
              onRemove={(id) =>
                updateDay(day.dayOfWeek, (current) => ({
                  ...current,
                  ranges: current.ranges.filter((range) => range.id !== id),
                }))
              }
            />
          ))}
        </ul>
        {formError ? (
          <p role="alert" className="text-sm text-error-on-container">
            {formError}
          </p>
        ) : null}
        <SaveControls
          isPending={save.isPending}
          errorMessage={save.isError ? save.error.message : null}
          savedCount={savedCount}
          buttonRef={saveButtonRef}
        />
      </form>
      <SlotPreview
        slots={slots.data}
        isPending={slots.isPending}
        isError={slots.isError}
        errorMessage={
          slots.error instanceof Error
            ? slots.error.message
            : 'Could not load your open slots right now.'
        }
        onRetry={() => {
          void slots.refetch();
        }}
      />
    </PageContainer>
  );
}

function AvailabilityHeader() {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="font-display text-3xl font-bold text-on-surface">Availability</h1>
      <p className="text-sm text-on-surface-variant">
        Set the hours you can tutor each week. Open slots appear for the next 14 days.
      </p>
    </header>
  );
}
