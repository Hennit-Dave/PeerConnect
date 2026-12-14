import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { NotificationsView } from './notifications-view';

/** `/notifications` (PRD §15). */
export async function NotificationsScreen() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=${encodeURIComponent('/notifications')}`);

  return <NotificationsView viewerId={user.id} />;
}
