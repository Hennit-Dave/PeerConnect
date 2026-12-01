import { LandingAudience } from './landing-audience';
import { LandingCta } from './landing-cta';
import { LandingFlow } from './landing-flow';
import { LandingFooter } from './landing-footer';
import { LandingHeader } from './landing-header';
import { LandingHero } from './landing-hero';

/** `landing-page` scopes the CSS smooth scroll in globals.css to this page only. */
export function LandingPage() {
  return (
    <div className="landing-page">
      <LandingHeader />
      <main>
        <LandingHero />
        <LandingFlow />
        <LandingAudience />
        <LandingCta />
      </main>
      <LandingFooter />
    </div>
  );
}
