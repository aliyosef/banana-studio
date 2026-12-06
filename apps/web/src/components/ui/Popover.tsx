import * as RPopover from '@radix-ui/react-popover';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const PopoverRoot = RPopover.Root;
export const PopoverTrigger = RPopover.Trigger;
export const PopoverClose = RPopover.Close;

export function PopoverContent({
  children,
  align = 'start',
  className,
  sideOffset = 8,
}: {
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
  className?: string;
  sideOffset?: number;
}) {
  return (
    <RPopover.Portal>
      <RPopover.Content
        align={align}
        sideOffset={sideOffset}
        collisionPadding={12}
        className={cn(
          'z-[var(--z-dropdown)] w-72 rounded-lg border border-border bg-elevated p-3 shadow-[var(--shadow-md)]',
          'data-[state=open]:animate-[menu-in_140ms_var(--ease-out)] focus:outline-none',
          className,
        )}
      >
        {children}
      </RPopover.Content>
    </RPopover.Portal>
  );
}
