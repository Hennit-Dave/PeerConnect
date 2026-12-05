import { ButtonLink } from '@/components/ui/button-link';
import { EmptyState } from '@/components/ui/empty-state';

import { REQUEST_UNAVAILABLE_MESSAGE } from '../error-messages';

export function BackToOpenRequestsLink() {
  return (
    <ButtonLink href="/requests" variant="outline" className="text-sm">
      Back to open requests
    </ButtonLink>
  );
}

/** One panel for every case the viewer may not see, so nothing reveals whether a row exists. */
export function RequestUnavailable() {
  return <EmptyState message={REQUEST_UNAVAILABLE_MESSAGE} action={<BackToOpenRequestsLink />} />;
}
