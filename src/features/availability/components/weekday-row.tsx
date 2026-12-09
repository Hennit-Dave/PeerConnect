import { useRef } from 'react';
import { flushSync } from 'react-dom';
import Trash2 from 'lucide-react/icons/trash-2';

import { MAX_RANGES_PER_DAY, TIME_INPUT_STEP_SECONDS } from '../constants';
import type { RangeDraft } from '../draft';
import { rangeFieldLabel, type RangeField } from '../range-label';
import type { FieldError } from '../schemas';

import { DaySwitch } from './day-switch';

type WeekdayRowProps = {
  label: string;
  dayOfWeek: number;
  isOn: boolean;
  ranges: readonly RangeDraft[];
  fieldErrors: readonly FieldError[];
  isDisabled: boolean;
  onToggle: () => void;
  onChangeRange: (id: string, patch: Partial<Pick<RangeDraft, 'start' | 'end'>>) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
};

/*
 * iOS Safari gives a time field its own minimum width and native look, and then ignores
 * `w-full`. `appearance-none` plus `min-w-0 max-w-full` let it fit the card. iOS centres the
 * value; `text-left` reaches the WebKit value box through the preflight's `text-align: inherit`.
 */
const FIELD_CLASS =
  'min-h-11 w-full min-w-0 max-w-full appearance-none rounded-input border border-outline bg-surface-container-lowest px-3 text-left text-base text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-surface-container-high';

function fieldError(
  fieldErrors: readonly FieldError[],
  dayOfWeek: number,
  rangeIndex: number,
  field: RangeField,
): string | undefined {
  return fieldErrors.find(
    (error) =>
      error.dayOfWeek === dayOfWeek && error.rangeIndex === rangeIndex && error.field === field,
  )?.message;
}

export function WeekdayRow({
  label,
  dayOfWeek,
  isOn,
  ranges,
  fieldErrors,
  isDisabled,
  onToggle,
  onChangeRange,
  onAdd,
  onRemove,
}: WeekdayRowProps) {
  const switchRef = useRef<HTMLButtonElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const rowRef = useRef<HTMLLIElement>(null);

  function removeRange(id: string) {
    // The pressed button leaves the page, so render first and then move focus within the day.
    flushSync(() => onRemove(id));
    (addButtonRef.current ?? switchRef.current)?.focus();
  }

  function addRange() {
    flushSync(onAdd);
    const starts = rowRef.current?.querySelectorAll<HTMLInputElement>('input[data-field="start"]');
    starts?.[starts.length - 1]?.focus();
  }

  return (
    <li
      ref={rowRef}
      className="flex min-w-0 flex-col gap-3 rounded-card border border-outline-variant bg-surface-container-low p-3"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-on-surface">{label}</h2>
        <DaySwitch
          ref={switchRef}
          label={label}
          isOn={isOn}
          isDisabled={isDisabled}
          onToggle={onToggle}
        />
      </div>

      {isOn ? (
        <ul className="flex min-w-0 flex-col gap-3">
          {ranges.map((range, index) => {
            const startError = fieldError(fieldErrors, dayOfWeek, index, 'start');
            const endError = fieldError(fieldErrors, dayOfWeek, index, 'end');
            const startErrorId = `${range.id}-start-error`;
            const endErrorId = `${range.id}-end-error`;
            return (
              <li key={range.id} className="flex min-w-0 flex-col gap-2">
                <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-end">
                  <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-semibold text-on-surface">
                    <span>{rangeFieldLabel(label, 'start', index, ranges.length)}</span>
                    <input
                      type="time"
                      data-field="start"
                      step={TIME_INPUT_STEP_SECONDS}
                      disabled={isDisabled}
                      value={range.start}
                      aria-invalid={startError ? true : undefined}
                      aria-describedby={startError ? startErrorId : undefined}
                      onChange={(event) => onChangeRange(range.id, { start: event.target.value })}
                      className={FIELD_CLASS}
                    />
                  </label>
                  <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-semibold text-on-surface">
                    <span>{rangeFieldLabel(label, 'end', index, ranges.length)}</span>
                    <input
                      type="time"
                      step={TIME_INPUT_STEP_SECONDS}
                      disabled={isDisabled}
                      value={range.end}
                      aria-invalid={endError ? true : undefined}
                      aria-describedby={endError ? endErrorId : undefined}
                      onChange={(event) => onChangeRange(range.id, { end: event.target.value })}
                      className={FIELD_CLASS}
                    />
                  </label>
                  {index === 0 ? (
                    // The first range is cleared with the switch. Keep its slot so the fields
                    // line up with later ranges and nothing moves when a second one appears.
                    <span aria-hidden="true" className="hidden size-11 shrink-0 sm:block" />
                  ) : (
                    <button
                      type="button"
                      disabled={isDisabled}
                      aria-label={`Remove ${label} hours ${index + 1}`}
                      onClick={() => removeRange(range.id)}
                      className="inline-flex size-11 shrink-0 items-center justify-center self-end rounded-button text-on-surface-variant transition-colors duration-instant hover:bg-surface-container-high hover:text-on-surface focus-visible:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:bg-surface-container-highest disabled:opacity-50"
                    >
                      <Trash2 aria-hidden="true" className="size-5" />
                    </button>
                  )}
                </div>
                {startError ? (
                  <p id={startErrorId} role="alert" className="text-sm text-error-on-container">
                    {startError}
                  </p>
                ) : null}
                {endError ? (
                  <p id={endErrorId} role="alert" className="text-sm text-error-on-container">
                    {endError}
                  </p>
                ) : null}
              </li>
            );
          })}
          {ranges.length < MAX_RANGES_PER_DAY ? (
            <li>
              <button
                ref={addButtonRef}
                type="button"
                disabled={isDisabled}
                aria-label={`Add hours on ${label}`}
                onClick={addRange}
                className="inline-flex min-h-11 items-center justify-center rounded-button px-3 text-sm font-semibold text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
              >
                Add hours
              </button>
            </li>
          ) : null}
        </ul>
      ) : (
        <p className="text-sm text-on-surface-variant">Unavailable</p>
      )}
    </li>
  );
}
