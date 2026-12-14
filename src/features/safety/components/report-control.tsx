'use client';

import Flag from 'lucide-react/icons/flag';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/modal-dialog';

import { useSendReport } from '../hooks/use-send-report';
import { ReportForm } from './report-form';

type ReportControlProps = {
  person: { id: string; name: string };
  bookingId: string | null;
};

/** "Report", then a dialog that asks what happened (PRD §12). */
export function ReportControl({ person, bookingId }: ReportControlProps) {
  const [isOpen, setIsOpen] = useState(false);
  const report = useSendReport();
  const isSendingRef = useRef(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  function close() {
    // A second Escape can close the dialog while a report is on its way. That one keeps running,
    // and its answer shows when the dialog is opened again.
    if (!report.isPending) report.reset();
    setIsOpen(false);
    triggerRef.current?.focus();
  }

  function send(reason: string) {
    // The ref closes the gap before the pending state renders (CS-05).
    if (isSendingRef.current) return;
    isSendingRef.current = true;
    report.mutate(
      { reportedUserId: person.id, bookingId, reason },
      {
        onSettled: () => {
          isSendingRef.current = false;
        },
      },
    );
  }

  return (
    <>
      <Button
        ref={triggerRef}
        variant="outline"
        onClick={() => setIsOpen(true)}
        className="text-sm"
      >
        <Flag aria-hidden="true" className="size-5 shrink-0" />
        <span>
          Report<span className="sr-only"> {person.name}</span>
        </span>
      </Button>
      {isOpen ? (
        <ModalDialog
          title={`Report ${person.name}`}
          isPending={report.isPending}
          doneMessage={report.isSuccess ? 'Report sent.' : null}
          onClose={close}
        >
          <ReportForm
            personName={person.name}
            isPending={report.isPending}
            errorMessage={report.error?.message ?? null}
            onSubmit={send}
          />
        </ModalDialog>
      ) : null}
    </>
  );
}
