import { ProfileScreen } from '@/features/profile/components/profile-screen';

type ProfilePageProps = {
  params: Promise<{ userId: string }>;
};

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { userId } = await params;

  return (
    <main>
      <ProfileScreen userId={userId} />
    </main>
  );
}
