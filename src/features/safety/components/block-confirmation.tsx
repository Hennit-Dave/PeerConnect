import BellOff from 'lucide-react/icons/bell-off';
import CalendarClock from 'lucide-react/icons/calendar-clock';
import EyeOff from 'lucide-react/icons/eye-off';
import MessageCircleOff from 'lucide-react/icons/message-circle-off';

import { FormError } from '@/components/ui/form-error';
import { ModalDismissButton } from '@/components/ui/modal-dialog';
import { PendingButton } from '@/components/ui/pending-button';

type BlockConfirmationProps = {
  personName: string;
  isPending: boolean;
  errorMessage: string | null;
  onConfirm: () => void;
};

/** What a block does, and nothing the server does not do (N-07, N-08, R-12). */
export function BlockConfirmation({
  personName,
  isPending,
  errorMessage,
  onConfirm,
}: BlockConfirmationProps) {
  const effects = [
    {
      icon: EyeOff,
      text: 'You will not see each other’s open requests, and neither of you can claim the other’s.',
    },
    {
      icon: MessageCircleOff,
      text: 'Neither of you can send the other chat messages. Past messages stay.',
    },
    {
      icon: CalendarClock,
      text: 'A session you already have is not cancelled, but its time cannot be picked or changed.',
    },
    {
      icon: BellOff,
      text: `${personName} is not told. You can unblock them at any time.`,
    },
  ];

  return (
    <div className="mt-4 flex flex-col gap-4">
      <ul className="flex flex-col gap-3 text-sm text-on-surface">
        {effects.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3">
            <Icon aria-hidden="true" className="size-5 shrink-0" />
            <span className="min-w-0 wrap-anywhere">{text}</span>
          </li>
        ))}
      </ul>
      <FormError message={errorMessage} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <PendingButton variant="danger" isPending={isPending} onClick={onConfirm}>
          {isPending ? 'Blocking…' : 'Block'}
        </PendingButton>
        <ModalDismissButton isPending={isPending}>Not now</ModalDismissButton>
      </div>
    </div>
  );
}
