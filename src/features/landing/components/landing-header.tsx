import { BrandLogo } from '@/components/ui/brand-logo';
import { TextLink } from '@/components/ui/text-link';

import { CreateAccountLink } from './create-account-link';

const SECTION_LINKS = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#who-it-is-for', label: 'Who it is for' },
] as const;

/**
 * Single-page header (R-07). Section links are plain hash anchors on `/`, so they
 * work without JavaScript. Below md only the logo and "Sign in" show.
 */
export function LandingHeader() {
  return (
    <header className="sticky top-0 z-30 h-16 border-b border-outline-variant bg-surface">
      <div className="mx-auto flex h-full w-full max-w-5xl items-center gap-4 px-4">
        <div className="flex flex-1 items-center">
          <BrandLogo size="md" href="/" />
        </div>
        <nav aria-label="Page sections" className="hidden md:block">
          <ul className="flex items-center gap-6">
            {SECTION_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="inline-flex min-h-11 items-center rounded-button text-sm font-semibold text-on-surface transition-colors duration-short ease-standard hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-1 items-center justify-end gap-4">
          <TextLink href="/login">Sign in</TextLink>
          <div className="hidden md:block">
            <CreateAccountLink />
          </div>
        </div>
      </div>
    </header>
  );
}
