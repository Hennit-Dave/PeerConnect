import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { SessionsView } from './sessions-view';

/** `/bookings`: every session the viewer is part of, as tutor or as requester (R-11). */
export async function SessionsScreen() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=${encodeURIComponent('/bookings')}`);

  return <SessionsView viewerId={user.id} />;
}
