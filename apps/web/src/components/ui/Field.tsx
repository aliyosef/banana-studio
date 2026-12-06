import type { ReactNode } from 'react';
import { useId } from 'react';
import { cn } from '@/lib/cn';

interface FieldProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  optionalLabel?: string;
  className?: string;
  children: (props: { id: string; describedBy?: string }) => ReactNode;
}

export function Field({
  label,
  hint,
  error,
  optional,
  optionalLabel,
  className,
  children,
}: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [errId, hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium text-ink">
          {label}
          {optional && (
            <span className="text-xs font-normal text-faint">{optionalLabel}</span>
          )}
        </label>
      )}
      {children({ id, describedBy })}
      {error ? (
        <p id={errId} className="text-xs text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-xs leading-relaxed text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
