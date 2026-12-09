import type { ReactNode } from 'react';

import { BrandLogo } from '@/components/ui/brand-logo';
import { createClient } from '@/lib/supabase/server';

import { AppNav } from './app-nav';

type AppShellProps = {
  children: ReactNode;
};

const MAIN_ID = 'main-content';

/**
 * The frame around every signed-in screen: on phones a logo bar with the nav floating at the
 * bottom, from `sm` a top bar, and from `lg` a sidebar, where the pages still get their full
 * reading width. It is not an access check.
 */
export async function AppShell({ children }: AppShellProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // The proxy and each screen send a signed-out visitor to sign in, with the return path
  // that a layout does not know.
  if (!user) return children;

  return (
    <div className="group/shell flex min-h-dvh flex-col lg:flex-row">
      <a
        href={`#${MAIN_ID}`}
        className="sr-only rounded-button bg-surface-container-lowest text-sm font-semibold text-primary underline shadow-modal focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Skip to main content
      </a>
      <header className="border-b border-outline-variant bg-surface-container-lowest lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex flex-col gap-1 px-4 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 lg:sticky lg:top-0 lg:flex-col lg:items-stretch lg:justify-start lg:py-6">
          <BrandLogo size="sm" />
          <AppNav viewerId={user.id} />
        </div>
      </header>
      <main
        id={MAIN_ID}
        tabIndex={-1}
        className="min-w-0 flex-1 max-sm:pb-floating-nav focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      >
        {children}
      </main>
    </div>
  );
}
