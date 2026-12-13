'use client';

import { useState } from 'react';
import { DayPicker } from 'react-day-picker';

import { Button } from '@/components/ui/button';
import { formatLocalDateLabel, getBrowserTimeZone, getDefaultFutureDate } from '@/lib/time/format';
import { formatTimeZoneName } from '@/lib/time/zone-name';

import { REQUEST_TIMES_MAX } from '../constants';
import { END_BEFORE_START_ERROR, START_IN_FUTURE_ERROR } from '../schemas';

export type LocalTimeRow = {
  id: string;
  date: Date;
  startTime: string;
  endTime: string;
};

type PreferredTimesPickerProps = {
  rows: readonly LocalTimeRow[];
  rowErrors: Record<number, string>;
  isDisabled: boolean;
  onChange: (nextRows: LocalTimeRow[]) => void;
};

type PreferredTimeRowProps = {
  row: LocalTimeRow;
  index: number;
  error?: string;
  isCalendarOpen: boolean;
  isDisabled: boolean;
  onToggleCalendar: () => void;
  onSelectDate: (date: Date) => void;
  onUpdate: (patch: Partial<LocalTimeRow>) => void;
  onRemove: () => void;
};

/*
 * iOS Safari draws its own time field and ignores `min-h-11`, so it came out shorter than the
 * Date button. `appearance-none` plus a fixed `h-11` give all three the same 44 px height;
 * `min-w-0 max-w-full` keep it inside the card. iOS centres the value; `text-left` reaches
 * the WebKit value box through the preflight's `text-align: inherit`.
 */
const TIME_FIELD_CLASS =
  'h-11 min-h-11 min-w-0 max-w-full appearance-none rounded-input border border-outline bg-surface-container-lowest px-3 text-left text-sm text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-surface-container-high';

const DAY_PICKER_CLASS_NAMES = {
  root: 'text-sm text-on-surface',
  months: 'flex flex-col',
  month_caption: 'mb-2 flex items-center justify-between font-semibold',
  nav: 'flex items-center gap-1',
  button_previous:
    'inline-flex min-h-11 min-w-11 items-center justify-center rounded-button text-on-surface hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  button_next:
    'inline-flex min-h-11 min-w-11 items-center justify-center rounded-button text-on-surface hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  weekdays: 'grid grid-cols-7 text-center text-xs text-on-surface-variant',
  week: 'grid grid-cols-7',
  day_button:
    'inline-flex min-h-11 min-w-11 items-center justify-center rounded-button text-sm hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  selected: 'bg-primary-container font-semibold text-primary-on-container rounded-button',
  today: 'underline font-semibold',
};

function PreferredTimeRow({
  row,
  index,
  error,
  isCalendarOpen,
  isDisabled,
  onToggleCalendar,
  onSelectDate,
  onUpdate,
  onRemove,
}: PreferredTimeRowProps) {
  const errorId = `${row.id}-error`;
  const isStartError = error === START_IN_FUTURE_ERROR || (Boolean(error) && !row.startTime);
  const isEndError =
    error === END_BEFORE_START_ERROR || (Boolean(error) && Boolean(row.startTime) && !row.endTime);

  return (
    <li className="flex flex-col gap-3 rounded-card border border-outline-variant bg-surface-container-low p-3">
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-on-surface">Date</span>
          <button
            type="button"
            disabled={isDisabled}
            aria-expanded={isCalendarOpen}
            aria-label={`Choose date for preferred time ${index + 1}`}
            onClick={onToggleCalendar}
            className="inline-flex min-h-11 items-center rounded-input border border-outline bg-surface-container-lowest px-3 text-sm font-semibold text-on-surface hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
          >
            {formatLocalDateLabel(row.date)}
          </button>
        </div>

        <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
          <span>Start</span>
          <input
            type="time"
            disabled={isDisabled}
            aria-label={`Start time for preferred time ${index + 1}`}
            aria-invalid={isStartError ? 'true' : undefined}
            aria-describedby={isStartError ? errorId : undefined}
            value={row.startTime}
            onChange={(e) => onUpdate({ startTime: e.target.value })}
            className={TIME_FIELD_CLASS}
          />
        </label>

        <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface">
          <span>End</span>
          <input
            type="time"
            disabled={isDisabled}
            aria-label={`End time for preferred time ${index + 1}`}
            aria-invalid={isEndError ? 'true' : undefined}
            aria-describedby={isEndError ? errorId : undefined}
            value={row.endTime}
            onChange={(e) => onUpdate({ endTime: e.target.value })}
            className={TIME_FIELD_CLASS}
          />
        </label>

        <button
          type="button"
          disabled={isDisabled}
          aria-label={`Remove preferred time ${index + 1}`}
          onClick={onRemove}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-button px-2 text-sm text-on-surface-variant underline hover:text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
        >
          Remove
        </button>
      </div>

      {isCalendarOpen ? (
        <div className="overflow-x-auto rounded-card border border-outline-variant bg-surface-container-lowest p-3">
          <DayPicker
            mode="single"
            selected={row.date}
            onSelect={(selected) => {
              if (selected) onSelectDate(selected);
            }}
            classNames={DAY_PICKER_CLASS_NAMES}
          />
        </div>
      ) : null}

      {error ? (
        <p id={errorId} className="text-sm text-error-on-container" role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}

export function PreferredTimesPicker({
  rows,
  rowErrors,
  isDisabled,
  onChange,
}: PreferredTimesPickerProps) {
  const [openCalendarId, setOpenCalendarId] = useState<string | null>(null);
  const [nextId, setNextId] = useState(1);
  const zoneName = formatTimeZoneName(getBrowserTimeZone());

  function addRow() {
    if (rows.length >= REQUEST_TIMES_MAX || isDisabled) return;
    const id = `time-row-${nextId}`;
    setNextId((n) => n + 1);
    onChange([
      ...rows,
      {
        id,
        date: getDefaultFutureDate(),
        startTime: '14:00',
        endTime: '15:00',
      },
    ]);
  }

  function updateRow(index: number, patch: Partial<LocalTimeRow>) {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function removeRow(index: number) {
    const target = rows[index];
    if (target && openCalendarId === target.id) setOpenCalendarId(null);
    onChange(rows.filter((_, i) => i !== index));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-on-surface">
            Preferred times (optional, up to {REQUEST_TIMES_MAX})
          </h2>
          <p className="text-xs text-on-surface-variant">Times are in your time zone: {zoneName}</p>
        </div>
        {rows.length < REQUEST_TIMES_MAX ? (
          <Button type="button" variant="outline" disabled={isDisabled} onClick={addRow}>
            Add preferred time
          </Button>
        ) : null}
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-on-surface-variant">
          No preferred times: tutors will propose a time later.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((row, index) => (
            <PreferredTimeRow
              key={row.id}
              row={row}
              index={index}
              error={rowErrors[index]}
              isCalendarOpen={openCalendarId === row.id}
              isDisabled={isDisabled}
              onToggleCalendar={() => setOpenCalendarId(openCalendarId === row.id ? null : row.id)}
              onSelectDate={(selected) => {
                updateRow(index, { date: selected });
                setOpenCalendarId(null);
              }}
              onUpdate={(patch) => updateRow(index, patch)}
              onRemove={() => removeRow(index)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
