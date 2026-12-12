import CalendarClock from 'lucide-react/icons/calendar-clock';
import CalendarX from 'lucide-react/icons/calendar-x';
import CircleCheck from 'lucide-react/icons/circle-check';
import Clock from 'lucide-react/icons/clock';
import LoaderCircle from 'lucide-react/icons/loader-circle';
import RefreshCw from 'lucide-react/icons/refresh-cw';
import type { ComponentType, ReactNode, SVGProps } from 'react';

import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button-link';
import { formatTimeUntil } from '@/lib/time/countdown';
import { formatLocalDateTime } from '@/lib/time/format';

import type { TimedCallAccess } from '../call-polling';
import {
  BACK_TO_SESSION_LABEL,
  CALL_ENDED_COPY,
  CALL_PREPARING_COPY,
  CALL_PREPARING_TIMEOUT_COPY,
  CALL_TOO_EARLY_DETAIL,
  CALL_WAITING_FOR_TIME_COPY,
  CALL_WAITING_FOR_TIME_DETAIL,
} from '../constants';

type CallStatusPanelProps = {
  bookingId: string;
  access: TimedCallAccess;
  hasTimedOut: boolean;
  isRetrying: boolean;
  onTryAgain: () => void;
};

type PanelProps = {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  detail?: string;
  isBusy?: boolean;
  children?: ReactNode;
};

function Panel({ icon: Icon, title, detail, isBusy = false, children }: PanelProps) {
  return (
    <section
      aria-busy={isBusy}
      className="flex flex-col items-start gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-5 shadow-card sm:p-6"
    >
      <div className="flex items-start gap-3">
        <Icon
          aria-hidden="true"
          className={`mt-0.5 size-6 shrink-0 text-primary ${isBusy ? 'motion-safe:animate-spin' : ''}`}
        />
        <div className="flex flex-col gap-1">
          <p role="status" className="text-lg font-semibold text-on-surface">
            {title}
          </p>
          {detail ? <p className="text-sm text-on-surface-variant">{detail}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Every state before and after the call (PRD §9). The server's state picks the panel. */
export function CallStatusPanel({
  bookingId,
  access,
  hasTimedOut,
  isRetrying,
  onTryAgain,
}: CallStatusPanelProps) {
  const backLink = (
    <ButtonLink href={`/bookings/${bookingId}`} variant="outline" className="text-sm">
      {BACK_TO_SESSION_LABEL}
    </ButtonLink>
  );

  switch (access.state) {
    case 'waiting_for_time':
      return (
        <Panel
          icon={CalendarX}
          title={CALL_WAITING_FOR_TIME_COPY}
          detail={CALL_WAITING_FOR_TIME_DETAIL}
        >
          {backLink}
        </Panel>
      );
    case 'too_early': {
      const opensAt = access.opensAtUtc ?? '';
      // Counted from the last answer, so render stays pure; polling keeps it fresh (B-07).
      const until = formatTimeUntil(opensAt, access.fetchedAtMs);
      return (
        <Panel
          icon={Clock}
          title={`The call opens at ${formatLocalDateTime(opensAt)}`}
          detail={until ? `That is ${until}. ${CALL_TOO_EARLY_DETAIL}` : CALL_TOO_EARLY_DETAIL}
        >
          {backLink}
        </Panel>
      );
    }
    case 'preparing':
      return hasTimedOut ? (
        <Panel
          icon={CalendarClock}
          title={CALL_PREPARING_COPY}
          detail={CALL_PREPARING_TIMEOUT_COPY}
        >
          <Button
            variant="secondary"
            className="text-sm"
            isPending={isRetrying}
            onClick={onTryAgain}
          >
            <RefreshCw aria-hidden="true" className="size-5 shrink-0" />
            Try again
          </Button>
        </Panel>
      ) : (
        <Panel icon={LoaderCircle} title={CALL_PREPARING_COPY} isBusy />
      );
    case 'ended':
      return (
        <Panel icon={CircleCheck} title={CALL_ENDED_COPY}>
          {backLink}
        </Panel>
      );
    case 'ready':
      return null;
  }
}
