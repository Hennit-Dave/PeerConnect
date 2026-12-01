type SubjectTagProps = {
  name: string;
  role: 'tutor' | 'seeking';
  onRemove?: () => void;
  isRemoving?: boolean;
};

export function SubjectTag({ name, role, onRemove, isRemoving }: SubjectTagProps) {
  const roleLabel = role === 'tutor' ? 'Tutor' : 'Seeking';

  return (
    <span className="inline-flex min-h-11 items-center gap-2 rounded-badge bg-primary-container px-3 text-sm font-semibold text-primary-on-container">
      <span>
        {name} · {roleLabel}
      </span>
      {onRemove ? (
        <button
          type="button"
          className="min-h-11 min-w-11 rounded-button px-2 text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:text-on-surface-variant"
          onClick={onRemove}
          disabled={isRemoving}
          aria-label={`Remove ${name} (${roleLabel})`}
        >
          Remove
        </button>
      ) : null}
    </span>
  );
}
