import { AuthShell } from '@/features/auth/components/auth-shell';
import { LoginForm } from '@/features/auth/components/login-form';
import { getSafeRedirectPath } from '@/lib/auth/safe-redirect';

type LoginPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeRedirectPath(params.next, '/');

  return (
    <AuthShell illustration="call">
      <LoginForm nextPath={nextPath} />
    </AuthShell>
  );
}
