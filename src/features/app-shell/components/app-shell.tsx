import type { ReactNode } from 'react';

import { BrandLogo } from '@/components/ui/brand-logo';
import { NotificationBell } from '@/features/notifications/components/notification-bell';
import { SuspensionGate } from '@/features/safety/components/suspension-gate';
import { readSuspension } from '@/features/safety/read-suspension';
import { createClient } from '@/lib/supabase/server';

import { AppNav } from './app-nav';

type AppShellProps = {
  children: ReactNode;
};

const MAIN_ID = 'main-content';

/*
 * An open conversation (`data-chat-view`, `/chat?booking=`) holds the shell to the screen
 * height, so only its message list scrolls and the page never grows long. `h-chat-viewport` is
 * `100dvh`, which follows the phone browser's own bars, or the height above an iOS keyboard
 * while one is up (useVisualViewportHeight); `min-h-0` lets it go below `min-h-dvh` then.
 * Every other screen scrolls as a normal page.
 */
const SHELL_CLASS =
  'group/shell flex min-h-dvh flex-col lg:flex-row has-[[data-chat-view]]:h-chat-viewport has-[[data-chat-view]]:min-h-0 has-[[data-chat-view]]:overflow-hidden';

/*
 * Below `sm` the page keeps room for the floating nav. In a conversation, while the message
 * box has focus the nav steps aside (see AppNav), so that room shrinks to `pb-typing-gap` and
 * the message bar sits right above the keyboard.
 */
const MAIN_CLASS =
  'min-w-0 flex-1 max-sm:pb-floating-nav has-[[data-chat-view]]:flex has-[[data-chat-view]]:min-h-0 has-[[data-chat-view]]:flex-col max-sm:has-[[data-chat-view]_textarea:focus]:pb-typing-gap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary';

/**
 * The frame around every signed-in screen: on phones a bar with the logo and the bell, and the
 * nav floating at the bottom; from `sm` a top bar (the logo and the bell above the five nav
 * items until `md`, where they share one row); and from `lg` a sidebar, where the pages still
 * get their full reading width. The bell stays beside the logo at every width (PRD §15). A
 * suspended person gets the notice in its place (PRD §12). It is not an access check.
 */
export async function AppShell({ children }: AppShellProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // The proxy and each screen send a signed-out visitor to sign in, with the return path
  // that a layout does not know.
  if (!user) return children;
  const wasSuspendedAtLoad = await readSuspension(user.id);

  return (
    <SuspensionGate viewerId={user.id} wasSuspendedAtLoad={wasSuspendedAtLoad}>
      <div className={SHELL_CLASS}>
        <a
          href={`#${MAIN_ID}`}
          className="sr-only rounded-button bg-surface-container-lowest text-sm font-semibold text-primary underline shadow-modal focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Skip to main content
        </a>
        <header className="border-b border-outline-variant bg-surface-container-lowest lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
          <div className="flex flex-col gap-1 px-4 py-1 sm:py-2 md:flex-row md:items-center md:justify-between md:gap-4 lg:sticky lg:top-0 lg:flex-col lg:items-stretch lg:justify-start lg:py-6">
            <div className="flex items-center justify-between gap-2">
              <BrandLogo size="sm" />
              <NotificationBell viewerId={user.id} />
            </div>
            <AppNav viewerId={user.id} />
          </div>
        </header>
        <main id={MAIN_ID} tabIndex={-1} className={MAIN_CLASS}>
          {children}
        </main>
      </div>
    </SuspensionGate>
  );
}
