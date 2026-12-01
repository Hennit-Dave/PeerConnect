import { redirect } from 'next/navigation';

import { ProfileEditForm } from '@/features/profile/components/profile-edit-form';
import { createClient } from '@/lib/supabase/server';

export default async function ProfileEditPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <main>
      <ProfileEditForm userId={user.id} />
    </main>
  );
}
