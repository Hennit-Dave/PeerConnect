'use client';

import type { Ref } from 'react';
import CalendarClock from 'lucide-react/icons/calendar-clock';
import Info from 'lucide-react/icons/info';

import { Button } from '@/components/ui/button';

import { RESCHEDULE_CLOSED_MESSAGE, RESCHEDULE_LIMIT_MESSAGE } from '../constants';
import { reschedulesLeftLabel, type RescheduleOption } from '../reschedule-option';

type RescheduleControlProps = {
  option: RescheduleOption;
  rescheduleCount: number;
  buttonRef: Ref<HTMLButtonElement>;
  onStart: () => void;
};

/** The Reschedule button, or the sentence that takes its place (PRD §13, R-09). */
export function RescheduleControl({
  option,
  rescheduleCount,
  buttonRef,
  onStart,
}: RescheduleControlProps) {
  if (option === 'hidden') return null;

  if (option !== 'available') {
    return (
      <p className="flex w-full items-start gap-2 text-sm text-on-surface-variant">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {option === 'limit_reached' ? RESCHEDULE_LIMIT_MESSAGE : RESCHEDULE_CLOSED_MESSAGE}
      </p>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        ref={buttonRef}
        variant="outline"
        onClick={onStart}
        aria-describedby="reschedules-left"
        className="text-sm"
      >
        <CalendarClock aria-hidden="true" className="size-5 shrink-0" />
        Reschedule
      </Button>
      <p id="reschedules-left" className="text-xs text-on-surface-variant">
        {reschedulesLeftLabel(rescheduleCount)}
      </p>
    </div>
  );
}
