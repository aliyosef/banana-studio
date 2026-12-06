import { forwardRef } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  invalid?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, options, invalid, ...props },
  ref,
) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(
          'h-10 w-full appearance-none rounded-md border border-border bg-surface ps-3.5 pe-10 text-base text-ink',
          'outline-none transition-[border,box-shadow] duration-150 ease-[var(--ease-out)]',
          'focus:border-border-strong focus:ring-2 focus:ring-ring disabled:opacity-50',
          invalid && 'border-danger',
          className,
        )}
        {...props}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-faint inset-inline-end-3" />
    </div>
  );
});
