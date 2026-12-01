type HeroCallTileProps = {
  /** Left edge of the tile inside the hero illustration's viewBox. */
  x: number;
  y: number;
  tone: 'indigo' | 'coral';
};

/** Body fill and a dark detail per tone. Flat token colours, no skin tones. */
const TONE_CLASSES = {
  indigo: { body: 'fill-primary', detail: 'fill-primary-on-container' },
  coral: { body: 'fill-tertiary', detail: 'fill-tertiary-on' },
} as const;

/**
 * One video-call tile (128 x 120 units) with a flat, neck-less person: a round head,
 * a rounded torso and a hair shape that tells the two peers apart. Decorative only.
 */
export function HeroCallTile({ x, y, tone }: HeroCallTileProps) {
  const classes = TONE_CLASSES[tone];

  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="128" height="120" rx="14" className="fill-surface-container-high" />
      <rect x="10" y="10" width="32" height="8" rx="4" className="fill-surface-container-lowest" />
      <path d="M28 120v-16a28 28 0 0 1 28-28h16a28 28 0 0 1 28 28v16z" className={classes.body} />
      <circle cx="64" cy="48" r="20" className={classes.body} />
      {tone === 'indigo' ? (
        <path
          d="M44 48a20 20 0 0 1 40 0c-5-7-12-10-20-10s-15 3-20 10z"
          className={classes.detail}
        />
      ) : (
        <>
          <circle cx="80" cy="30" r="9" className={classes.detail} />
          <path
            d="M44 48a20 20 0 0 1 40 0c-8-2-14-8-16-14-4 8-14 13-24 14z"
            className={classes.detail}
          />
        </>
      )}
    </g>
  );
}
