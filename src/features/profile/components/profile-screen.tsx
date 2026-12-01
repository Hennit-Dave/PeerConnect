import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { ProfileView } from './profile-view';

type ProfileScreenProps = {
  userId: string;
};

export async function ProfileScreen({ userId }: ProfileScreenProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return <ProfileView viewerId={user.id} userId={userId} />;
}
