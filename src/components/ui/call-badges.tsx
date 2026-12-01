/**
 * Small decorative SVG parts for the call illustration. Each draws at the viewBox
 * position its caller gives it. Render inside an `aria-hidden` svg.
 */

/**
 * Chat bubble with typing dots. The one ambient loop, off under reduced motion. The drift
 * sits on an inner group: a CSS transform would override the outer `transform` attribute.
 */
export function TypingBubble({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="illustration-drift motion-reduce:animate-none">
        <rect
          width="88"
          height="34"
          rx="17"
          className="fill-surface-container-lowest stroke-outline-variant"
          strokeWidth="2"
        />
        <path d="M9 31l-3 13 19-13z" className="fill-surface-container-lowest" />
        <path
          d="M9 33l-3 11 19-11"
          className="stroke-outline-variant"
          strokeWidth="2"
          strokeLinejoin="round"
          fill="none"
        />
        <circle cx="28" cy="17" r="4" className="fill-primary" />
        <circle cx="44" cy="17" r="4" className="fill-primary" />
        <circle cx="60" cy="17" r="4" className="fill-primary" />
      </g>
    </g>
  );
}

/** Coral pill with a dark check: the request was claimed. */
export function ClaimedBadge({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="48" height="28" rx="14" className="fill-tertiary" />
      <path
        d="M14 14l5 5 10-10"
        className="stroke-tertiary-on"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/** Coral pill with a dark padlock, for the password-reset views. */
export function LockBadge({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="48" height="28" rx="14" className="fill-tertiary" />
      <path
        d="M20 13v-2a4 4 0 0 1 8 0v2"
        className="stroke-tertiary-on"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <rect x="18" y="13" width="12" height="9" rx="2.5" className="fill-tertiary-on" />
    </g>
  );
}
