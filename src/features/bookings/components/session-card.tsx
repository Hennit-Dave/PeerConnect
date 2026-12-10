import Link from 'next/link';
import CalendarDays from 'lucide-react/icons/calendar-days';
import GraduationCap from 'lucide-react/icons/graduation-cap';
import HandHelping from 'lucide-react/icons/hand-helping';

import { Avatar } from '@/components/ui/avatar';
import { StatusBadge } from '@/components/ui/status-badge';
import { SubjectChip } from '@/components/ui/subject-chip';
import { getBrowserTimeZone } from '@/lib/time/format';

import {
  sessionCardAction,
  sessionCardTime,
  sessionRoleLabel,
  type SessionListItem,
  type SessionSection,
} from '../sessions-list';
import { SessionCardActionLine } from './session-card-action';

type SessionCardProps = {
  item: SessionListItem;
  section: SessionSection;
};

/**
 * One session on `/bookings` (R-11). The details are one link to `/bookings/[id]`; the
 * reschedule line sits below it, outside the link, so no link is nested in another.
 */
export function SessionCard({ item, section }: SessionCardProps) {
  const time = sessionCardTime(item, getBrowserTimeZone());
  const action = sessionCardAction(item, section);
  const RoleIcon = item.isTutor ? GraduationCap : HandHelping;

  return (
    <article className="flex flex-col rounded-card border border-outline-variant bg-surface-container-lowest shadow-card">
      <Link
        href={`/bookings/${item.id}`}
        className={`flex min-h-11 flex-col gap-3 p-4 transition-colors duration-instant hover:bg-surface-container-low active:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5 ${action ? 'rounded-t-card' : 'rounded-card'}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={item.otherName} />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-base font-semibold text-on-surface">
                {item.otherName}
              </span>
              <span className="flex items-center gap-1.5 text-sm text-on-surface-variant">
                <RoleIcon aria-hidden="true" className="size-4 shrink-0" />
                {sessionRoleLabel(item.isTutor)}
              </span>
            </div>
          </div>
          <span className="shrink-0">
            <StatusBadge status={item.status} />
          </span>
        </div>
        {item.subjects.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label="Subjects">
            {item.subjects.map((subject) => (
              <li key={subject.id}>
                <SubjectChip name={subject.name} tone="neutral" />
              </li>
            ))}
          </ul>
        ) : null}
        {/* Plain text, one line (SEC-11). */}
        {item.description ? (
          <p className="truncate text-sm text-on-surface">{item.description}</p>
        ) : null}
        <p className="flex items-start gap-2 text-sm text-on-surface">
          <CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0 break-words">
            {time.when}
            {time.zoneName ? (
              <span className="text-on-surface-variant">, {time.zoneName}</span>
            ) : null}
          </span>
        </p>
      </Link>
      {action ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-outline-variant px-4 py-3 sm:px-5">
          <SessionCardActionLine action={action} otherName={item.otherName} />
        </div>
      ) : null}
    </article>
  );
}
