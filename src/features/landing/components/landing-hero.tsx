import Link from 'next/link';

import { TextLink } from '@/components/ui/text-link';

import { HeroRequestCard } from './hero-request-card';

const FLOAT_PILLS = ['Post a request', 'A peer claims it', 'Meet on video'] as const;

export function LandingHero() {
  return (
    <section className="bg-surface px-4 py-16">
      <div className="landing-hero-enter mx-auto grid w-full max-w-5xl gap-10 md:grid-cols-2 md:items-center">
        <div className="flex flex-col gap-6">
          <p className="text-sm font-semibold text-on-surface-variant">PeerConnect</p>
          <h1 className="text-3xl font-semibold text-on-surface md:text-4xl">
            Peer-to-peer academic help across any school
          </h1>
          <p className="text-base text-on-surface-variant">
            Post what you need, match with a peer, chat, and meet on video — one account that seeks
            help or tutors, subject by subject.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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

        <div className="relative flex w-full max-w-md flex-col items-center gap-4 md:items-stretch">
          <ul className="pointer-events-none relative hidden h-16 w-full md:block" aria-hidden="true">
            {FLOAT_PILLS.map((label, index) => (
              <li
                key={label}
                className={`landing-float-pill absolute w-fit rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs font-semibold text-on-surface shadow-card motion-reduce:animate-none ${
                  index === 0
                    ? 'left-0 top-0'
                    : index === 1
                      ? 'right-0 top-0'
                      : 'inset-x-0 top-8 mx-auto'
                }`}
              >
                {label}
              </li>
            ))}
          </ul>
          <ul className="flex flex-wrap justify-center gap-2 md:hidden" aria-hidden="true">
            {FLOAT_PILLS.map((label) => (
              <li
                key={label}
                className="rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs font-semibold text-on-surface"
              >
                {label}
              </li>
            ))}
          </ul>
          <HeroRequestCard />
        </div>
      </div>
    </section>
  );
}
