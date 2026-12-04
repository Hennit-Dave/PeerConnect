import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { AvailabilityView } from './availability-view';

export async function AvailabilityScreen() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent('/availability')}`);
  }

  return <AvailabilityView userId={user.id} />;
}
