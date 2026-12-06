import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function EmptyState({
  icon,
  title,
  body,
  action,
  className,
}: {
  icon?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border',
        'bg-surface/40 px-6 py-16 text-center',
        className,
      )}
    >
      {icon && (
        <div className="grid size-14 place-items-center rounded-full bg-primary-wash text-primary-text">
          {icon}
        </div>
      )}
      <div className="flex max-w-sm flex-col gap-1.5">
        <h3 className="text-md font-semibold text-ink-strong">{title}</h3>
        {body && <p className="text-sm leading-relaxed text-muted">{body}</p>}
      </div>
      {action}
    </div>
  );
}
