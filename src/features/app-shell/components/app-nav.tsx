'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentType, ReactNode, SVGProps } from 'react';
import CalendarCheck from 'lucide-react/icons/calendar-check';
import CalendarClock from 'lucide-react/icons/calendar-clock';
import ClipboardList from 'lucide-react/icons/clipboard-list';
import MessageCircle from 'lucide-react/icons/message-circle';
import User from 'lucide-react/icons/user';

import { useProfile } from '@/features/profile/hooks/use-profile';

import { activeNavItem } from '../active-nav-item';

type AppNavProps = {
  viewerId: string;
};

type NavLinkProps = {
  href: string;
  isCurrent: boolean;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  children: ReactNode;
};

/*
 * Below `sm` the nav is a pill floating over the bottom of the page: five equal cells with
 * the icon above a short label, and the current cell is a pill inside it. From `sm` it is the top row, and from `lg` the sidebar.
 * While a text field has focus (an on-screen keyboard is likely open) the bar steps aside;
 * `group/shell` is on the shell's outer element.
 *
 * Pressing a button takes focus from the field, so the bar is back before the finger lifts. If
 * the button is under it, the bar would take the rest of the tap and nothing would happen. So it
 * lets the pointer through while something in the page is pressed.
 */
const NAV_CLASS =
  'fixed inset-x-4 bottom-floating-nav z-40 rounded-button-pill border border-outline-variant bg-surface-container-lowest p-1 shadow-modal max-sm:group-has-[textarea:focus,input:not([type=checkbox]):not([type=radio]):focus]/shell:hidden max-sm:group-has-[main_:active]/shell:pointer-events-none sm:static sm:min-w-0 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none';

const LINK_CLASS =
  'flex min-h-14 min-w-11 flex-col items-center justify-center gap-0.5 rounded-button-pill px-1 text-xs transition-colors duration-instant active:bg-surface-container-highest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:min-h-11 sm:min-w-0 sm:flex-row sm:justify-start sm:gap-1 sm:rounded-button sm:px-3 sm:text-sm';

function NavLink({ href, isCurrent, icon: Icon, children }: NavLinkProps) {
  // Box, darker text and heavier weight together mark the current page, so it does not
  // rest on the fill colour alone.
  const stateClass = isCurrent
    ? 'bg-surface-container-high font-semibold text-on-surface'
    : 'font-normal text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface';

  return (
    <Link
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      className={`${LINK_CLASS} ${stateClass}`}
    >
      {/* Same size as the sm line height; the colour follows the label (currentColor). */}
      <Icon aria-hidden="true" className="size-5 shrink-0" />
      {children}
    </Link>
  );
}

export function AppNav({ viewerId }: AppNavProps) {
  const current = activeNavItem(usePathname(), viewerId);
  // Shares the profile screen's cache entry, so a saved name shows here without a reload.
  // While loading, on error or with no name set, the link still reads "Profile" and works.
  const fullName = useProfile(viewerId, viewerId).data?.full_name?.trim();

  return (
    <nav aria-label="Main" className={NAV_CLASS}>
      <ul className="grid grid-cols-5 gap-1 sm:flex sm:items-center lg:flex-col lg:items-stretch">
        <li className="min-w-0">
          <NavLink href="/requests" isCurrent={current === 'requests'} icon={ClipboardList}>
            Requests
          </NavLink>
        </li>
        <li className="min-w-0">
          <NavLink href="/availability" isCurrent={current === 'availability'} icon={CalendarClock}>
            Availability
          </NavLink>
        </li>
        <li className="min-w-0">
          <NavLink href="/bookings" isCurrent={current === 'sessions'} icon={CalendarCheck}>
            Sessions
          </NavLink>
        </li>
        <li className="min-w-0">
          <NavLink href="/chat" isCurrent={current === 'chat'} icon={MessageCircle}>
            Chat
          </NavLink>
        </li>
        <li className="min-w-0 sm:flex-1 sm:max-w-52 lg:max-w-none">
          <NavLink href={`/profile/${viewerId}`} isCurrent={current === 'profile'} icon={User}>
            {/* The phone cell is a fifth of the bar, so it keeps the short label. */}
            <span className={fullName ? 'sm:hidden' : undefined}>Profile</span>
            {fullName ? (
              <span className="hidden min-w-0 truncate sm:inline">
                {fullName}
                <span className="sr-only">, your profile</span>
              </span>
            ) : null}
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}
