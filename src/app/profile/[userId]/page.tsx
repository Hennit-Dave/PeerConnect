import { redirect } from 'next/navigation';

import { ProfileView } from '@/features/profile/components/profile-view';
import { createClient } from '@/lib/supabase/server';

type ProfilePageProps = {
  params: Promise<{ userId: string }>;
};

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { userId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <main>
      <ProfileView viewerId={user.id} userId={userId} />
    </main>
  );
}
