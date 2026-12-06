import * as RMenu from '@radix-ui/react-dropdown-menu';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const MenuRoot = RMenu.Root;
export const MenuTrigger = RMenu.Trigger;

export function MenuContent({
  children,
  align = 'end',
  className,
}: {
  children: ReactNode;
  align?: 'start' | 'center' | 'end';
  className?: string;
}) {
  return (
    <RMenu.Portal>
      <RMenu.Content
        align={align}
        sideOffset={6}
        className={cn(
          'z-[var(--z-dropdown)] min-w-44 rounded-lg border border-border bg-elevated p-1.5',
          'shadow-[var(--shadow-md)] data-[state=open]:animate-[menu-in_140ms_var(--ease-out)]',
          className,
        )}
      >
        {children}
      </RMenu.Content>
    </RMenu.Portal>
  );
}

export function MenuItem({
  children,
  onSelect,
  icon,
  tone = 'default',
  className,
}: {
  children: ReactNode;
  onSelect?: () => void;
  icon?: ReactNode;
  tone?: 'default' | 'danger';
  className?: string;
}) {
  return (
    <RMenu.Item
      onSelect={onSelect}
      className={cn(
        'flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm outline-none',
        'transition-colors data-[highlighted]:bg-surface-2',
        tone === 'danger'
          ? 'text-danger data-[highlighted]:bg-danger-wash'
          : 'text-ink',
        className,
      )}
    >
      {icon && <span className="text-muted">{icon}</span>}
      {children}
    </RMenu.Item>
  );
}

export function MenuSeparator() {
  return <RMenu.Separator className="my-1 h-px bg-border" />;
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return (
    <RMenu.Label className="px-2.5 py-1.5 text-xs font-medium text-faint">
      {children}
    </RMenu.Label>
  );
}
