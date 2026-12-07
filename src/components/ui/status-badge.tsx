import type { ReactNode } from 'react';

import type { Enums } from '@/types/database.types';

/** A request's or a booking's status. `cancelled` belongs to both and reads the same. */
type Status = Enums<'request_status'> | Enums<'booking_status'>;

type StatusBadgeProps = {
  status: Status;
};

const CHECK_ICON = (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-3.5 shrink-0"
  >
    <circle cx="8" cy="8" r="5.5" />
    <path d="m5.5 8.2 1.7 1.7 3.3-3.5" />
  </svg>
);

const CLOCK_ICON = (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-3.5 shrink-0"
  >
    <circle cx="8" cy="8" r="5.5" />
    <path d="M8 5.2V8l2 1.2" />
  </svg>
);

const STATUS_META: Record<Status, { label: string; classes: string; icon: ReactNode }> = {
  open: {
    label: 'Open',
    classes: 'bg-warning-container text-warning-on-container',
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        className="size-3.5 shrink-0"
      >
        <circle cx="8" cy="8" r="5.5" />
        <circle cx="8" cy="8" r="2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  claimed: {
    label: 'Claimed',
    classes: 'bg-success-container text-success-on-container',
    icon: CHECK_ICON,
  },
  expired: {
    label: 'Expired',
    classes: 'bg-surface-container-high text-on-surface',
    icon: CLOCK_ICON,
  },
  cancelled: {
    label: 'Cancelled',
    // L-21: red container uses dark error-on-container text (12.38:1 contrast).
    classes: 'bg-error-container text-error-on-container',
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        className="size-3.5 shrink-0"
      >
        <circle cx="8" cy="8" r="5.5" />
        <path d="M5.8 5.8 10.2 10.2M10.2 5.8 5.8 10.2" />
      </svg>
    ),
  },
  confirmed: {
    label: 'Confirmed',
    classes: 'bg-success-container text-success-on-container',
    icon: CHECK_ICON,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-surface-container-high text-on-surface',
    icon: CHECK_ICON,
  },
  no_show: {
    label: 'No-show',
    classes: 'bg-warning-container text-warning-on-container',
    icon: CLOCK_ICON,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const meta = STATUS_META[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-badge px-2.5 py-1 text-xs font-semibold ${meta.classes}`}
    >
      {meta.icon}
      <span className="sr-only">Status: </span>
      <span>{meta.label}</span>
    </span>
  );
}
