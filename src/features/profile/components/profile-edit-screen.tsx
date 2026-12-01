import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { ProfileEditForm } from './profile-edit-form';

export async function ProfileEditScreen() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return <ProfileEditForm userId={user.id} />;
}
