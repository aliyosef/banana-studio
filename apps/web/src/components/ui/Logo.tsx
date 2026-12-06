import { cn } from '@/lib/cn';

/**
 * Square brand mark. An SVG rather than a bitmap so it stays crisp at every
 * size the app asks for, from the 22px collapsed sidebar to the 32px login
 * header. Swap `public/logo.svg` to re-brand an instance.
 */
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <img
      src="/logo.svg"
      alt=""
      width={size}
      height={size}
      className={cn('shrink-0 object-contain', className)}
      aria-hidden
    />
  );
}

/**
 * Full brand lockup: the mark plus the product name. The name is live text, not
 * part of the image, so it inherits the app's font and theme colours and stays
 * legible to screen readers in both languages.
 */
export function Logo({
  collapsed = false,
  className,
}: {
  collapsed?: boolean;
  className?: string;
}) {
  if (collapsed) {
    return (
      <span className={cn('grid size-8 place-items-center rounded-lg bg-surface-2 ring-1 ring-border', className)}>
        <LogoMark size={22} />
      </span>
    );
  }
  return (
    <span className={cn('flex items-center gap-2.5 overflow-hidden', className)}>
      <LogoMark size={28} />
      <span className="truncate text-[15px] font-semibold tracking-tight text-text">Banana Studio</span>
    </span>
  );
}
