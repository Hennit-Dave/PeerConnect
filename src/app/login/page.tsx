import { AuthIntro } from '@/features/auth/components/auth-intro';
import { LoginForm } from '@/features/auth/components/login-form';
import { getSafeRedirectPath } from '@/lib/auth/safe-redirect';

type LoginPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeRedirectPath(params.next, '/');

  return (
    <main className="min-h-dvh bg-surface">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4 py-8">
        <AuthIntro />
        <LoginForm nextPath={nextPath} />
      </div>
    </main>
  );
}
