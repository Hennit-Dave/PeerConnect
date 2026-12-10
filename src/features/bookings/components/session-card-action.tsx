import CalendarClock from 'lucide-react/icons/calendar-clock';
import CalendarPlus from 'lucide-react/icons/calendar-plus';
import Info from 'lucide-react/icons/info';

import { ButtonLink } from '@/components/ui/button-link';

import type { SessionCardAction } from '../sessions-list';

type SessionCardActionLineProps = {
  action: SessionCardAction;
  /** Several cards share the button words, so each says whose session it is to a reader. */
  otherName: string;
};

/** The reschedule line under an upcoming card (PRD §13, R-09, R-11). */
export function SessionCardActionLine({ action, otherName }: SessionCardActionLineProps) {
  const whose = <span className="sr-only">, session with {otherName}</span>;

  if (action.kind === 'note') {
    return (
      <p className="flex items-start gap-2 text-sm text-on-surface-variant">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {action.text}
      </p>
    );
  }

  if (action.kind === 'pick_time') {
    return (
      <ButtonLink href={action.href} className="text-sm">
        <CalendarPlus aria-hidden="true" className="size-5 shrink-0" />
        Pick a time
        {whose}
      </ButtonLink>
    );
  }

  return (
    <>
      <p className="text-sm text-on-surface-variant">{action.leftLabel}</p>
      <ButtonLink href={action.href} variant="outline" className="text-sm">
        <CalendarClock aria-hidden="true" className="size-5 shrink-0" />
        Reschedule
        {whose}
      </ButtonLink>
    </>
  );
}
