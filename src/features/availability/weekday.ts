/**
 * DB-16: day_of_week 0 is Sunday, matching Postgres extract(dow) and Date.getDay().
 * The editor lists Monday first. The stored number does not change.
 */
export const WEEKDAYS = [
  { dayOfWeek: 1, label: 'Monday' },
  { dayOfWeek: 2, label: 'Tuesday' },
  { dayOfWeek: 3, label: 'Wednesday' },
  { dayOfWeek: 4, label: 'Thursday' },
  { dayOfWeek: 5, label: 'Friday' },
  { dayOfWeek: 6, label: 'Saturday' },
  { dayOfWeek: 0, label: 'Sunday' },
] as const;

export type Weekday = (typeof WEEKDAYS)[number];
