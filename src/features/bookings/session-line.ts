import { displayName } from '@/features/profile/display-name';
import { formatTimeZoneName } from '@/lib/time/zone-name';
import { sessionInZone } from '@/lib/time/zoned-session';

export const ZONE_NOT_SHARED_NOTE = 'time zone not shared yet';

export type SessionPerson = {
  fullName: string | null;
  isViewer: boolean;
  timeZone: string | null;
};

/**
 * One participant's line on the booking screen: who, then the session in their clock with the
 * zone in plain words, "Pacific Time" rather than "America/Los_Angeles" (DS-15).
 */
export function sessionLine(
  person: SessionPerson,
  startUtc: string,
  endUtc: string,
  locale?: string,
): { label: string; detail: string } {
  const name = displayName(person.fullName);
  const session = sessionInZone(startUtc, endUtc, person.timeZone, locale);
  const note = session.isShared ? '' : ` (${ZONE_NOT_SHARED_NOTE})`;

  return {
    label: person.isViewer ? `${name} (you)` : name,
    detail: `${session.when}, ${formatTimeZoneName(session.timeZone, locale, startUtc)}${note}`,
  };
}
