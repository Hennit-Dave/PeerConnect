type AvatarProps = {
  name: string | null | undefined;
};

function initialsFromName(name: string | null | undefined): string {
  if (!name || btrim(name) === '') return '?';
  const parts = btrim(name).split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const second = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + second).toUpperCase() || '?';
}

function btrim(value: string): string {
  return value.trim();
}

export function Avatar({ name }: AvatarProps) {
  return (
    <span
      className="inline-flex size-11 items-center justify-center rounded-avatar bg-primary-container text-sm font-semibold text-primary-on-container"
      aria-hidden="true"
    >
      {initialsFromName(name)}
    </span>
  );
}
