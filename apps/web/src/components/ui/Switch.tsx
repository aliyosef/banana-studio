import * as RSwitch from '@radix-ui/react-switch';
import { cn } from '@/lib/cn';

export function Switch({
  checked,
  onCheckedChange,
  id,
  className,
  'aria-label': ariaLabel,
}: {
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  id?: string;
  className?: string;
  'aria-label'?: string;
}) {
  return (
    <RSwitch.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      aria-label={ariaLabel}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent',
        'bg-surface-2 outline-none transition-colors duration-200 ease-[var(--ease-out)]',
        'focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:bg-primary',
        className,
      )}
    >
      <RSwitch.Thumb
        className={cn(
          'pointer-events-none block size-5 rounded-full bg-white shadow-[var(--shadow-sm)]',
          'transition-transform duration-200 ease-[var(--ease-out)]',
          'translate-x-0.5 data-[state=checked]:translate-x-[1.375rem]',
          'rtl:-translate-x-0.5 rtl:data-[state=checked]:-translate-x-[1.375rem]',
        )}
      />
    </RSwitch.Root>
  );
}
