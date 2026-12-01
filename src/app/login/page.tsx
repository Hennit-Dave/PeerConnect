import { LoginForm } from '@/features/auth/components/login-form';
import { getSafeRedirectPath } from '@/lib/auth/safe-redirect';

type LoginPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeRedirectPath(params.next, '/');

  return (
    <main>
      <LoginForm nextPath={nextPath} />
    </main>
  );
}
