import { TextLink } from '@/components/ui/text-link';

import { CreateAccountLink } from './create-account-link';

export function LandingCta() {
  return (
    <section className="bg-tertiary-container px-4 py-16">
      <div className="landing-reveal mx-auto flex w-full max-w-3xl flex-col items-center gap-6 text-center">
        <h2 className="text-2xl font-semibold text-on-surface md:text-3xl">
          Ready to get peer help?
        </h2>
        <p className="text-base text-on-surface-variant">
          Create an account, confirm eligibility, and start with a subject you need — or one you can
          tutor.
        </p>
        <div className="flex flex-col items-center gap-3 sm:flex-row">
          <CreateAccountLink />
          <TextLink href="/login" weight="normal">
            Sign in
          </TextLink>
        </div>
      </div>
    </section>
  );
}
