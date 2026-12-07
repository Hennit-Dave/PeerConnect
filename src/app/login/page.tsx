import { AuthShell } from '@/features/auth/components/auth-shell';
import { LoginScreen } from '@/features/auth/components/login-screen';
import { illustrationFor, parseLinkResult, parseLoginView } from '@/features/auth/login-view';
import { getSafeRedirectPath } from '@/lib/auth/safe-redirect';

type LoginPageProps = {
  searchParams: Promise<{ next?: string; view?: string; error?: string; notice?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = getSafeRedirectPath(params.next, '/');
  const view = parseLoginView(params.view);

  return (
    <AuthShell illustration={illustrationFor(view)}>
      <LoginScreen
        view={view}
        nextPath={nextPath}
        linkResult={parseLinkResult(params.error, params.notice)}
      />
    </AuthShell>
  );
}
