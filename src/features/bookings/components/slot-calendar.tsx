'use client';

import { DayPicker } from 'react-day-picker';

import { calendarDateKey, dateFromCalendarKey } from '@/lib/time/calendar';

type SlotCalendarProps = {
  openKeys: ReadonlySet<string>;
  selectedKey: string | null;
  firstOpenKey: string | null;
  onSelect: (dayKey: string) => void;
};

const NAV_BUTTON_CLASS =
  'inline-flex size-11 items-center justify-center rounded-button text-primary hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/*
 * Tokens only: the library's stylesheet is not loaded (L-20). The grid keeps a 4 px gap
 * between cells (`border-spacing-1`) so two filled open days never touch. Each day stays
 * 44 px tall; on a narrow card the width gives way instead (a cell is about 41 px wide at
 * 360 px), so the button matches its cell and does not spill into the gap.
 */
const CLASS_NAMES = {
  root: 'w-full text-sm text-on-surface',
  months: 'w-full',
  month: 'flex w-full flex-wrap items-center',
  button_previous: NAV_BUTTON_CLASS,
  button_next: NAV_BUTTON_CLASS,
  chevron: 'size-5 fill-current',
  month_caption: 'flex-1 text-center font-semibold',
  month_grid: 'w-full table-fixed border-separate border-spacing-1',
  weekday: 'py-2 text-center text-xs font-normal text-on-surface-variant',
  day: 'p-0 text-center',
  day_button:
    'h-11 w-full rounded-button enabled:hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  disabled: 'text-on-surface-variant',
  today: 'underline',
};

const MODIFIER_CLASS_NAMES = {
  open: 'rounded-button bg-primary-container font-semibold text-primary-on-container data-selected:bg-primary data-selected:text-primary-on',
};

export function SlotCalendar({ openKeys, selectedKey, firstOpenKey, onSelect }: SlotCalendarProps) {
  const isOpenDay = (date: Date) => openKeys.has(calendarDateKey(date));

  return (
    <DayPicker
      mode="single"
      required
      navLayout="around"
      defaultMonth={firstOpenKey ? dateFromCalendarKey(firstOpenKey) : undefined}
      selected={selectedKey ? dateFromCalendarKey(selectedKey) : undefined}
      onSelect={(date: Date) => onSelect(calendarDateKey(date))}
      disabled={(date) => !isOpenDay(date)}
      modifiers={{ open: isOpenDay }}
      modifiersClassNames={MODIFIER_CLASS_NAMES}
      classNames={CLASS_NAMES}
    />
  );
}
