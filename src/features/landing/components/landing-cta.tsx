import Link from 'next/link';

import { TextLink } from '@/components/ui/text-link';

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
          <Link
            href="/signup"
            className="inline-flex min-h-11 items-center justify-center rounded-button bg-tertiary px-4 font-semibold text-tertiary-on duration-short ease-standard hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.98]"
          >
            Create an account
          </Link>
          <TextLink href="/login" weight="normal">
            Sign in
          </TextLink>
        </div>
      </div>
    </section>
  );
}
