type SubjectChipProps = {
  name: string;
  tone: 'tutor' | 'seeking' | 'neutral';
  removeLabel?: string;
  onRemove?: () => void;
  isRemoving?: boolean;
};

const TONE_CLASSES: Record<SubjectChipProps['tone'], string> = {
  tutor: 'bg-primary-container text-primary-on-container',
  // L-21: coral container uses dark text (tertiary-on-container).
  seeking: 'bg-tertiary-container text-tertiary-on-container',
  neutral: 'bg-surface-container-high text-on-surface',
};

export function SubjectChip({
  name,
  tone,
  removeLabel,
  onRemove,
  isRemoving = false,
}: SubjectChipProps) {
  const toneClass = TONE_CLASSES[tone];

  if (!onRemove) {
    return (
      <span
        className={`inline-flex min-h-8 items-center rounded-badge px-3 py-1 text-sm font-semibold ${toneClass}`}
      >
        {name}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex min-h-11 items-center gap-1 rounded-badge pl-3 pr-1 text-sm font-semibold ${toneClass}`}
    >
      <span>{name}</span>
      <button
        type="button"
        onClick={onRemove}
        disabled={isRemoving}
        aria-busy={isRemoving}
        aria-label={removeLabel ?? `Remove ${name}`}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-badge text-current transition-colors duration-instant hover:bg-scrim/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <svg
          className="size-4"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </span>
  );
}
