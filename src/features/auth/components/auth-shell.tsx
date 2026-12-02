import type { ReactNode } from 'react';

import { BrandLogo } from '@/components/ui/brand-logo';
import { TextLink } from '@/components/ui/text-link';

import { AuthIllustration } from './auth-illustration';

type AuthShellProps = {
  illustration: 'call' | 'reset';
  children: ReactNode;
};

/**
 * Shared frame for /login and /signup (R-07). From lg: form column and illustration panel
 * side by side. Below lg: one centred column with a compact illustration. The form block
 * is vertically centred in the viewport, never pinned to the top.
 */
export function AuthShell({ illustration, children }: AuthShellProps) {
  return (
    <main className="min-h-dvh bg-surface lg:grid lg:grid-cols-2">
      <div className="flex min-h-dvh flex-col items-center px-4 py-4">
        <div aria-hidden="true" className="flex-1 basis-0" />
        <div data-auth-block className="flex w-full max-w-96 flex-col gap-6">
          <div className="flex justify-center">
            <BrandLogo size="md" href="/" />
          </div>
          <AuthIllustration variant={illustration} className="mx-auto h-30 w-auto lg:hidden" />
          {children}
        </div>
        <div className="flex flex-1 basis-0 items-end justify-center pt-4">
          <nav aria-label="More about PeerConnect" className="flex items-center justify-center">
            <TextLink href="/" weight="normal" className="px-2 text-xs">
              What is PeerConnect?
            </TextLink>
            <TextLink href="/guidelines" weight="normal" className="px-2 text-xs">
              Guidelines
            </TextLink>
          </nav>
        </div>
      </div>
      <div className="hidden flex-col items-center justify-center gap-6 bg-surface-container p-12 lg:flex">
        <AuthIllustration variant={illustration} className="w-full max-w-md" />
        <p className="text-center text-sm text-on-surface">
          Post a request. A peer claims it. Meet on video.
        </p>
      </div>
    </main>
  );
}
