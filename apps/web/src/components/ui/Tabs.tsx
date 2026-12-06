import * as RTabs from '@radix-ui/react-tabs';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface TabItem {
  value: string;
  label: ReactNode;
  icon?: ReactNode;
}

export function Tabs({
  value,
  onValueChange,
  items,
  className,
}: {
  value: string;
  onValueChange: (v: string) => void;
  items: TabItem[];
  className?: string;
}) {
  return (
    <RTabs.Root value={value} onValueChange={onValueChange}>
      <RTabs.List
        className={cn(
          'flex items-center gap-1 border-b border-border',
          className,
        )}
      >
        {items.map((item) => (
          <RTabs.Trigger
            key={item.value}
            value={item.value}
            className={cn(
              'relative -mb-px inline-flex items-center gap-2 border-b-2 border-transparent px-3 py-2.5',
              'text-sm font-medium text-muted outline-none transition-colors',
              'hover:text-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:rounded-sm',
              'data-[state=active]:border-primary data-[state=active]:text-ink-strong',
            )}
          >
            {item.icon}
            {item.label}
          </RTabs.Trigger>
        ))}
      </RTabs.List>
    </RTabs.Root>
  );
}
