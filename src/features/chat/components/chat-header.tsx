import Link from 'next/link';
import type { MouseEvent } from 'react';
import ArrowLeft from 'lucide-react/icons/arrow-left';

import { StatusBadge } from '@/components/ui/status-badge';
import { TextLink } from '@/components/ui/text-link';
import type { Enums } from '@/types/database.types';

type ChatHeaderProps = {
  onBack: () => void;
  partner?: { id: string; name: string };
  status?: Enums<'booking_status'>;
};

export function ChatHeader({ onBack, partner, status }: ChatHeaderProps) {
  // A real link to `/chat`, so it also works opened in a new tab; a plain click goes back.
  function handleBack(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onBack();
  }

  return (
    <header className="flex items-center gap-2 border-b border-outline-variant pb-3">
      <Link
        href="/chat"
        onClick={handleBack}
        aria-label="Back to chats"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-button-pill text-on-surface transition-colors duration-instant hover:bg-surface-container-high active:bg-surface-container-highest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
      </Link>
      {partner ? (
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="flex min-w-0 text-lg font-semibold">
            <TextLink href={`/profile/${partner.id}`} className="max-w-full">
              <span className="min-w-0 truncate">{partner.name}</span>
            </TextLink>
          </h1>
          {status ? <StatusBadge status={status} /> : null}
        </div>
      ) : (
        <h1 className="text-lg font-semibold text-on-surface">Chat</h1>
      )}
    </header>
  );
}
