type AvatarProps = {
  name: string | null | undefined;
};

function initialsFromName(name: string | null | undefined): string | null {
  if (!name || name.trim() === '') return null;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  const initials = (first + second).toUpperCase();
  return initials || null;
}

export function Avatar({ name }: AvatarProps) {
  const initials = initialsFromName(name);

  return (
    <span
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-avatar bg-primary-container text-sm font-semibold text-primary-on-container"
      aria-hidden="true"
    >
      {initials ?? (
        <svg
          className="size-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M5 20a7 7 0 0 1 14 0" />
        </svg>
      )}
    </span>
  );
}
