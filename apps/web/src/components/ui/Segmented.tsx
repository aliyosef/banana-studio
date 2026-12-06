import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { useId } from 'react';
import { cn } from '@/lib/cn';

export interface SegmentedOption<T extends string> {
  value: T;
  label: ReactNode;
  hint?: ReactNode;
}

interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  className?: string;
  /** stacked = full-width rows with hint text (used for tier/model pickers) */
  variant?: 'inline' | 'stacked';
  ariaLabel?: string;
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  variant = 'inline',
  ariaLabel,
}: SegmentedProps<T>) {
  const layoutId = useId();

  if (variant === 'stacked') {
    return (
      <div role="radiogroup" aria-label={ariaLabel} className={cn('grid gap-2', className)}>
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(opt.value)}
              className={cn(
                'group relative flex items-start gap-3 rounded-md border p-3 text-start',
                'transition-colors duration-150 ease-[var(--ease-out)] outline-none',
                'focus-visible:ring-2 focus-visible:ring-ring',
                selected
                  ? 'border-primary bg-primary-wash'
                  : 'border-border bg-surface hover:border-border-strong hover:bg-surface-2',
              )}
            >
              <span
                className={cn(
                  'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border-2 transition-colors',
                  selected ? 'border-primary' : 'border-border-strong',
                )}
              >
                {selected && <span className="size-1.5 rounded-full bg-primary" />}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className={cn('text-sm font-medium', selected ? 'text-ink-strong' : 'text-ink')}>
                  {opt.label}
                </span>
                {opt.hint && <span className="text-xs text-muted">{opt.hint}</span>}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-md border border-border bg-surface-2 p-0.5',
        className,
      )}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative rounded-[8px] px-3 py-1.5 text-sm font-medium outline-none transition-colors',
              'focus-visible:ring-2 focus-visible:ring-ring',
              selected ? 'text-on-primary' : 'text-muted hover:text-ink',
            )}
          >
            {selected && (
              <motion.span
                layoutId={`seg-${layoutId}`}
                className="absolute inset-0 -z-0 rounded-[8px] bg-primary shadow-[var(--shadow-sm)]"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
