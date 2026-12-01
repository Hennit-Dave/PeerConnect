import { HeroCallTile } from './hero-call-tile';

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
      <rect
        x="24"
        y="24"
        width="312"
        height="188"
        rx="20"
        className="fill-surface-container-lowest stroke-outline-variant"
        strokeWidth="2"
      />

      <path d="M168 88h24" className="stroke-outline-variant" strokeWidth="3" fill="none" />
      <circle cx="180" cy="88" r="4" className="fill-primary" />
      <HeroCallTile x={40} y={40} tone="indigo" />
      <HeroCallTile x={192} y={40} tone="coral" />

      <rect x="132" y="172" width="96" height="28" rx="14" className="fill-surface-container" />
      <circle cx="156" cy="186" r="8" className="fill-surface-container-highest" />
      <circle cx="180" cy="186" r="8" className="fill-surface-container-highest" />
      <circle cx="204" cy="186" r="8" className="fill-error" />

      <rect x="8" y="10" width="48" height="28" rx="14" className="fill-tertiary" />
      <path
        d="M22 24l5 5 10-10"
        className="stroke-tertiary-on"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <g className="landing-illustration-drift motion-reduce:animate-none">
        <rect
          x="256"
          y="6"
          width="88"
          height="34"
          rx="17"
          className="fill-surface-container-lowest stroke-outline-variant"
          strokeWidth="2"
        />
        <path d="M265 37l-3 13 19-13z" className="fill-surface-container-lowest" />
        <path
          d="M265 39l-3 11 19-11"
          className="stroke-outline-variant"
          strokeWidth="2"
          strokeLinejoin="round"
          fill="none"
        />
        <circle cx="284" cy="23" r="4" className="fill-primary" />
        <circle cx="300" cy="23" r="4" className="fill-primary" />
        <circle cx="316" cy="23" r="4" className="fill-primary" />
      </g>
    </svg>
  );
}
