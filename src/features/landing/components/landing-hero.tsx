import { TextLink } from '@/components/ui/text-link';

import { CreateAccountLink } from './create-account-link';
import { HeroIllustration } from './hero-illustration';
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
            <CreateAccountLink />
            <TextLink href="/login" weight="normal">
              Sign in
            </TextLink>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg md:mb-56">
          <ul className="mb-4 flex flex-wrap justify-center gap-2 md:hidden" aria-hidden="true">
            {FLOAT_PILLS.map((label) => (
              <li
                key={label}
                className="rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs font-semibold text-on-surface"
              >
                {label}
              </li>
            ))}
          </ul>
          <div className="relative md:pt-12">
            <ul className="pointer-events-none absolute inset-0 z-20 hidden md:block" aria-hidden="true">
              {FLOAT_PILLS.map((label, index) => (
                <li
                  key={label}
                  className={`landing-float-pill absolute w-fit rounded-full border border-outline-variant bg-surface-container-lowest px-3 py-2 text-xs font-semibold text-on-surface shadow-card motion-reduce:animate-none ${
                    index === 0
                      ? 'left-0 top-0'
                      : index === 1
                        ? 'right-0 top-0'
                        : 'top-full left-0 mt-2'
                  }`}
                >
                  {label}
                </li>
              ))}
            </ul>
            <HeroIllustration />
            <div className="relative z-10 -mt-8 ml-auto w-full max-w-xs md:absolute md:top-full md:right-0 md:-mt-12 md:ml-0 md:w-64">
              <HeroRequestCard />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
