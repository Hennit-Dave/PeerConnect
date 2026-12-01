import { ClaimedBadge, LockBadge, TypingBubble } from '@/components/ui/call-badges';
import { CallWindow } from '@/components/ui/call-window';

type AuthIllustrationProps = {
  /** `reset` swaps the claimed check for a padlock on the password-reset views. */
  variant: 'call' | 'reset';
  className: string;
};

/** Decorative call scene for the auth screens, built from the same parts as the hero. */
export function AuthIllustration({ variant, className }: AuthIllustrationProps) {
  return (
    <svg viewBox="0 0 360 224" className={className} aria-hidden="true" focusable="false">
      <CallWindow />
      {variant === 'reset' ? <LockBadge x={8} y={10} /> : <ClaimedBadge x={8} y={10} />}
      <TypingBubble x={256} y={6} />
    </svg>
  );
}
