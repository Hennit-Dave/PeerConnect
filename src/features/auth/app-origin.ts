/**
 * Auth redirects must match supabase auth.site_url (localhost:3000, not 127.0.0.1).
 */
export function authAppOrigin(): string {
  if (typeof window === 'undefined') {
    return 'http://localhost:3000';
  }
  if (window.location.hostname === '127.0.0.1') {
    return `http://localhost:${window.location.port || '3000'}`;
  }
  return window.location.origin;
}
