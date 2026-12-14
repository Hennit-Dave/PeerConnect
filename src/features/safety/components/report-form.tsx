'use client';

import { useRef, useState, type FormEvent } from 'react';

import { CountedTextarea } from '@/components/ui/counted-textarea';
import { FormError } from '@/components/ui/form-error';
import { ModalDismissButton } from '@/components/ui/modal-dialog';
import { PendingButton } from '@/components/ui/pending-button';

import { REPORT_REASON_MAX_LENGTH } from '../constants';
import { parseReportReason } from '../schemas';

type ReportFormProps = {
  personName: string;
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (reason: string) => void;
};

export function ReportForm({ personName, isPending, errorMessage, onSubmit }: ReportFormProps) {
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const parsed = parseReportReason(reason);
    if (parsed.ok) {
      setReasonError(undefined);
      onSubmit(parsed.value);
      return;
    }
    setReasonError(parsed.error);
    reasonRef.current?.focus();
  }

  return (
    <form method="post" className="mt-4 flex flex-col gap-4" onSubmit={submit} noValidate>
      <CountedTextarea
        ref={reasonRef}
        id="report-reason"
        name="reason"
        label="What happened?"
        value={reason}
        maxLength={REPORT_REASON_MAX_LENGTH}
        note={`This goes to the PeerConnect developer. ${personName} is not told.`}
        error={reasonError}
        readOnly={isPending}
        aria-required="true"
        onChange={(event) => {
          setReason(event.target.value);
          setReasonError(undefined);
        }}
      />
      <FormError message={errorMessage} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <PendingButton type="submit" isPending={isPending}>
          {isPending ? 'Sending…' : 'Send report'}
        </PendingButton>
        <ModalDismissButton isPending={isPending}>Not now</ModalDismissButton>
      </div>
    </form>
  );
}
