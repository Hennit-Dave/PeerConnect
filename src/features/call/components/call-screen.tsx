import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { parseBookingId } from '../schemas';
import { CallView } from './call-view';

type CallScreenProps = {
  bookingId: string;
};

/** `/bookings/[id]/call` (PRD §9). The gate is `get_call_access`, asked from the client view. */
export async function CallScreen({ bookingId }: CallScreenProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/bookings/${bookingId}/call`)}`);
  }

  return <CallView bookingId={parseBookingId(bookingId)} viewerId={user.id} />;
}
