import { ClaimedBadge, TypingBubble } from '@/components/ui/call-badges';
import { CallWindow } from '@/components/ui/call-window';

/**
 * Original flat scene: two peers on a video call (two tiles and a control bar), a chat
 * bubble with typing dots, and a claimed check. Those facts are also in the landing
 * copy. Decorative only.
 *
 * The call window sits in front of a backing shape. The bottom 56 units of that shape
 * are left empty on purpose: the hero request card overlaps only that edge, never the
 * people or the call tiles.
 */
export function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 360 268"
      className="mx-auto w-full max-w-sm md:max-w-md"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="8" y="44" width="344" height="224" rx="32" className="fill-surface-container" />
      <CallWindow />
      <ClaimedBadge x={8} y={10} />
      <TypingBubble x={256} y={6} />
    </svg>
  );
}
