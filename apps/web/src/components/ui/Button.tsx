import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
type Size = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  iconStart?: ReactNode;
  iconEnd?: ReactNode;
  /** Render as the single child element (e.g. a router Link) instead of <button>. */
  asChild?: boolean;
}

const base =
  'group/btn relative inline-flex select-none items-center justify-center gap-2 rounded-md font-medium ' +
  'whitespace-nowrap transition-[background,color,border-color,box-shadow,transform,filter] duration-150 ' +
  'ease-[var(--ease-out)] outline-none focus-visible:ring-2 focus-visible:ring-ring ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-50 ' +
  'active:translate-y-px';

const variants: Record<Variant, string> = {
  primary:
    'bg-primary text-on-primary shadow-[var(--btn-raised)] hover:bg-primary-hover ' +
    'hover:shadow-[var(--btn-raised-hover)] active:shadow-[var(--btn-surface)]',
  secondary:
    'bg-surface text-ink border border-border shadow-[var(--btn-surface)] ' +
    'hover:border-border-strong hover:bg-surface-2 active:shadow-none',
  subtle: 'bg-surface-2 text-ink hover:bg-surface active:translate-y-0',
  ghost: 'text-muted hover:text-ink hover:bg-surface-2 active:translate-y-0',
  danger:
    'bg-danger text-white shadow-[var(--btn-raised)] hover:brightness-110 ' +
    'hover:shadow-[var(--btn-raised-hover)] active:shadow-[var(--btn-surface)]',
};

const sizes: Record<Size, string> = {
  sm: 'h-8 gap-1.5 px-3.5 text-[0.8125rem]',
  md: 'h-10 px-[18px] text-[0.9375rem]',
  lg: 'h-12 px-7 text-[1rem]',
  icon: 'h-10 w-10 p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = 'secondary',
    size = 'md',
    loading = false,
    iconStart,
    iconEnd,
    children,
    disabled,
    asChild = false,
    ...props
  },
  ref,
) {
  const classes = cn(base, variants[variant], sizes[size], className);

  if (asChild) {
    // Slot forwards classes onto the child (e.g. <Link>); icons/spinner are
    // omitted to keep a single child element valid.
    return (
      <Slot ref={ref} className={classes} {...props}>
        {children}
      </Slot>
    );
  }

  return (
    <button
      ref={ref}
      className={classes}
      disabled={disabled ?? loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : iconStart}
      {children}
      {!loading && iconEnd}
    </button>
  );
});
