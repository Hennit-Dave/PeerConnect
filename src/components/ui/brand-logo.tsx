import Link from 'next/link';

type BrandLogoProps = {
  size?: 'sm' | 'md';
  /** The logo only ever links home, which is why its accessible name says "home". */
  href?: '/';
};

const SIZE_CLASSES = {
  sm: { mark: 'size-7', word: 'text-base' },
  md: { mark: 'size-8', word: 'text-xl' },
} as const;

/** Original mark: two rounded speech bubbles overlapping, one peer talking to another. */
function BrandMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <path
        d="M17 4h7a5 5 0 0 1 5 5v12l-4-3h-8a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5Z"
        className="fill-surface-container-lowest stroke-primary"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M8 11h7a5 5 0 0 1 5 5v4a5 5 0 0 1-5 5H7l-4 3V16a5 5 0 0 1 5-5Z"
        className="fill-primary"
      />
      <circle
        cx="19"
        cy="12"
        r="3"
        className="fill-tertiary stroke-surface-container-lowest"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function BrandLogo({ size = 'md', href }: BrandLogoProps) {
  const classes = SIZE_CLASSES[size];
  const content = (
    <>
      <BrandMark className={`${classes.mark} shrink-0`} />
      <span className={`${classes.word} font-bold text-on-surface`}>PeerConnect</span>
    </>
  );

  if (!href) {
    return <span className="inline-flex items-center gap-2">{content}</span>;
  }

  return (
    <Link
      href={href}
      aria-label="PeerConnect home"
      className="inline-flex min-h-11 items-center gap-2 rounded-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {content}
    </Link>
  );
}
