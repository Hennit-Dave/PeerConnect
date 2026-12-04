import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { BookingView } from './booking-view';

type BookingScreenProps = {
  requestId: string;
};

export async function BookingScreen({ requestId }: BookingScreenProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/requests/${requestId}/book`)}`);
  }

  return <BookingView requestId={requestId} viewerId={user.id} />;
}
