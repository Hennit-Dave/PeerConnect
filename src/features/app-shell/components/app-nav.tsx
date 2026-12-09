'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { Avatar } from '@/components/ui/avatar';
import { useProfile } from '@/features/profile/hooks/use-profile';

import { activeNavItem } from '../active-nav-item';

type AppNavProps = {
  viewerId: string;
};

type NavLinkProps = {
  href: string;
  isCurrent: boolean;
  children: ReactNode;
};

const LINK_CLASS =
  'flex min-h-11 min-w-0 items-center gap-2 rounded-button border-b-2 px-2 text-sm font-semibold transition-colors duration-instant active:bg-surface-container-highest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-3';

function NavLink({ href, isCurrent, children }: NavLinkProps) {
  // The underline marks the current page without relying on the fill colour alone.
  const stateClass = isCurrent
    ? 'border-primary bg-surface-container-high text-on-surface'
    : 'border-transparent text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface';

  return (
    <Link
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      className={`${LINK_CLASS} ${stateClass}`}
    >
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
    <nav aria-label="Main" className="min-w-0">
      <ul className="flex items-center gap-1 lg:flex-col lg:items-stretch">
        <li>
          <NavLink href="/requests" isCurrent={current === 'requests'}>
            Requests
          </NavLink>
        </li>
        <li>
          <NavLink href="/availability" isCurrent={current === 'availability'}>
            Availability
          </NavLink>
        </li>
        <li className="min-w-0 flex-1 sm:max-w-52 lg:max-w-none">
          <NavLink href={`/profile/${viewerId}`} isCurrent={current === 'profile'}>
            <Avatar name={fullName} />
            <span className="truncate">{fullName || 'Profile'}</span>
            {fullName ? <span className="sr-only">, your profile</span> : null}
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}
