import { LandingPage } from '@/features/landing/components/landing-page';

/**
 * Signed-out visitors see the landing page (R-07).
 * Signed-in redirects are enforced in `src/proxy.ts`.
 */
export default function HomePage() {
  return <LandingPage />;
}
