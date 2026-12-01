import { Suspense } from 'react';

import { LoginForm } from '@/features/auth/components/login-form';

export default function LoginPage() {
  return (
    <main>
      <Suspense fallback={<p className="p-4 text-on-surface-variant">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
