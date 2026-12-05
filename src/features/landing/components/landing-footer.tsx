import { BrandLogo } from '@/components/ui/brand-logo';
import { TextLink } from '@/components/ui/text-link';

export function LandingFooter() {
  return (
    <footer className="border-t border-outline-variant bg-surface px-4 py-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <BrandLogo size="sm" />
        <TextLink href="/guidelines" weight="normal">
          Guidelines &amp; Policy
        </TextLink>
      </div>
    </footer>
  );
}
