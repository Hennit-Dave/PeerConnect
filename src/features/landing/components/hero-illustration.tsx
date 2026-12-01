/**
 * Original flat scene: two peers, a video window, a chat bubble, a claimed check.
 * Those facts are also in the landing copy. Decorative only.
 */
export function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 360 220"
      className="mx-auto w-full max-w-sm md:max-w-md"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="78" y="28" width="204" height="164" rx="24" className="fill-surface-container-low" />
      <rect
        x="102"
        y="48"
        width="156"
        height="120"
        rx="16"
        className="fill-surface-container-lowest stroke-outline-variant"
        strokeWidth="3"
      />
      <circle cx="46" cy="110" r="22" className="fill-primary" />
      <rect x="24" y="138" width="44" height="36" rx="16" className="fill-primary-container" />
      <circle cx="314" cy="110" r="22" className="fill-primary" />
      <rect x="292" y="138" width="44" height="36" rx="16" className="fill-primary-container" />
      <path
        d="M68 112H102M258 112H292"
        className="stroke-outline-variant"
        strokeWidth="3"
        fill="none"
      />
      <g className="landing-illustration-drift motion-reduce:animate-none">
        <rect x="122" y="68" width="92" height="36" rx="16" className="fill-surface-container" />
        <circle cx="152" cy="86" r="4" className="fill-primary" />
        <circle cx="168" cy="86" r="4" className="fill-primary" />
        <circle cx="184" cy="86" r="4" className="fill-primary" />
      </g>
      <rect x="198" y="124" width="40" height="24" rx="12" className="fill-tertiary" />
      <path
        d="M210 136l5 5 10-10"
        className="stroke-tertiary-on"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
