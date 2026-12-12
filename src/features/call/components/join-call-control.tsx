'use client';

import Video from 'lucide-react/icons/video';

import { ButtonLink } from '@/components/ui/button-link';
import { formatLocalDateTime } from '@/lib/time/format';

import { useCallAccess } from '../hooks/use-call-access';

type JoinCallControlProps = {
  viewerId: string;
  bookingId: string;
};

/**
 * The way into the call from `/bookings/[id]` (PRD §9). The button shows only when the server
 * says the call is open; before that, the opening time. Mount it only for a confirmed session
 * with a time.
 */
export function JoinCallControl({ viewerId, bookingId }: JoinCallControlProps) {
  const { query } = useCallAccess(viewerId, bookingId);
  const access = query.data;

  if (query.isPending) {
    return (
      <p className="text-sm text-on-surface-variant" aria-busy="true">
        Checking the call…
      </p>
    );
  }
  if (!access) {
    return <p className="text-sm text-on-surface-variant">We could not check the call just now.</p>;
  }
  if (access.state === 'preparing' || access.state === 'ready') {
    return (
      <ButtonLink href={`/bookings/${bookingId}/call`} className="self-start text-sm">
        <Video aria-hidden="true" className="size-5 shrink-0" />
        Join call
      </ButtonLink>
    );
  }
  if (access.state === 'too_early' && access.opensAtUtc) {
    return (
      <p className="text-sm text-on-surface-variant">
        The call opens at {formatLocalDateTime(access.opensAtUtc)}.
      </p>
    );
  }
  return null;
}
