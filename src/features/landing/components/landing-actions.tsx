import { TextLink } from '@/components/ui/text-link';

import { CreateAccountLink } from './create-account-link';

/**
 * The landing CTA pair. Below sm both links stack in one centred column at the same
 * width; from sm up they sit side by side. Layout classes only, no new button styles.
 */
export function LandingActions() {
  return (
    <div className="mx-auto flex w-full max-w-xs flex-col gap-3 sm:mx-0 sm:w-auto sm:max-w-none sm:flex-row sm:items-center">
      <CreateAccountLink />
      <TextLink href="/login" weight="normal" className="justify-center">
        Sign in
      </TextLink>
    </div>
  );
}
