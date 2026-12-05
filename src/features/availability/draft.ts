import type { AvailabilityTemplate } from './queries';
import { WEEKDAYS } from './weekday';

export type RangeDraft = {
  id: string;
  start: string;
  end: string;
};

export type DayDraft = {
  dayOfWeek: number;
  label: string;
  isOn: boolean;
  ranges: RangeDraft[];
};

export type EditorDraft = {
  timeZone: string;
  days: DayDraft[];
};

const DEFAULT_RANGE = { start: '09:00', end: '10:00' };

function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function nextRange(ranges: readonly Pick<RangeDraft, 'start' | 'end'>[]): {
  start: string;
  end: string;
} {
  const last = ranges[ranges.length - 1];
  if (!last) return DEFAULT_RANGE;
  const match = /^(\d{2}):(\d{2})$/.exec(last.end);
  if (!match) return DEFAULT_RANGE;
  const start = Number(match[1]) * 60 + Number(match[2]) + 15;
  const end = start + 60;
  if (end > 24 * 60) return DEFAULT_RANGE;
  return { start: formatMinutes(start), end: formatMinutes(end) };
}

export function draftFromTemplate(
  template: AvailabilityTemplate,
  browserZone: string,
  nextId: () => string,
): EditorDraft {
  const byDay = new Map<number, RangeDraft[]>();
  for (const range of template.ranges) {
    const list = byDay.get(range.dayOfWeek) ?? [];
    list.push({ id: nextId(), start: range.start, end: range.end });
    byDay.set(range.dayOfWeek, list);
  }

  return {
    timeZone: template.timeZone ?? browserZone,
    days: WEEKDAYS.map((day) => {
      const ranges = byDay.get(day.dayOfWeek) ?? [];
      return {
        dayOfWeek: day.dayOfWeek,
        label: day.label,
        isOn: ranges.length > 0,
        ranges,
      };
    }),
  };
}
