import { cn } from '@/lib/cn';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}

export function Avatar({
  name,
  hue = 152,
  size = 32,
  className,
}: {
  name: string;
  hue?: number;
  size?: number;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full font-medium select-none',
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        background: `oklch(0.62 0.1 ${hue} / 0.18)`,
        color: `oklch(0.78 0.12 ${hue})`,
        border: `1px solid oklch(0.62 0.1 ${hue} / 0.32)`,
      }}
      title={name}
    >
      {initials(name)}
    </span>
  );
}
