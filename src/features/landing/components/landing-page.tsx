import { LandingAudience } from './landing-audience';
import { LandingCta } from './landing-cta';
import { LandingFlow } from './landing-flow';
import { LandingFooter } from './landing-footer';
import { LandingHero } from './landing-hero';

export function LandingPage() {
  return (
    <main>
      <LandingHero />
      <LandingFlow />
      <LandingAudience />
      <LandingCta />
      <LandingFooter />
    </main>
  );
}
