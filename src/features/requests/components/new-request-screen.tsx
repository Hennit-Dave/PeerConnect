import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { NewRequestForm } from './new-request-form';

export async function NewRequestScreen() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return <NewRequestForm userId={user.id} />;
}
