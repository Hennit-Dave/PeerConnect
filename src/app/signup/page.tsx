import { AuthIntro } from '@/features/auth/components/auth-intro';
import { SignupForm } from '@/features/auth/components/signup-form';

export default function SignupPage() {
  return (
    <main className="min-h-dvh bg-surface">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4 py-8">
        <AuthIntro />
        <SignupForm />
      </div>
    </main>
  );
}
