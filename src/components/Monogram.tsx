function initialsOf(name: string): string {
  const parts = name
    .replace(/^(dr|mr|mrs|ms|miss|prof)\.?\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Monogram({
  name,
  large = false,
}: {
  name: string;
  large?: boolean;
}) {
  return (
    <span
      className={large ? 'monogram monogram-lg' : 'monogram'}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}
