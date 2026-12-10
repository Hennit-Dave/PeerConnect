export type NavItem = 'requests' | 'availability' | 'sessions' | 'chat' | 'profile';

function isWithin(pathname: string, route: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`);
}

/**
 * Which nav item a path belongs to. Another person's profile belongs to none, so nothing is
 * highlighted there. The Sessions list and every booking under it belong to Sessions (R-11). The path has no query string, so `/chat?booking=…` is
 * `/chat` here.
 */
export function activeNavItem(pathname: string, viewerId: string): NavItem | null {
  if (isWithin(pathname, '/requests')) return 'requests';
  if (isWithin(pathname, '/availability')) return 'availability';
  if (isWithin(pathname, '/bookings')) return 'sessions';
  if (pathname === '/chat') return 'chat';
  if (pathname === '/profile/edit' || pathname === `/profile/${viewerId}`) return 'profile';
  return null;
}
