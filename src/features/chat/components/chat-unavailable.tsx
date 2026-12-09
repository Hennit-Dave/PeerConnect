import { ButtonLink } from '@/components/ui/button-link';
import { EmptyState } from '@/components/ui/empty-state';

import { CHAT_UNAVAILABLE_COPY } from '../constants';

/** One state for a malformed id, a missing booking and someone else's booking (N-11, SEC-03). */
export function ChatUnavailable() {
  return (
    <EmptyState
      message={CHAT_UNAVAILABLE_COPY}
      action={
        <ButtonLink href="/chat" variant="outline" replace className="text-sm">
          Back to chats
        </ButtonLink>
      }
    />
  );
}
