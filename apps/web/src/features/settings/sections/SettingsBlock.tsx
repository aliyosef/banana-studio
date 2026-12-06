import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function SettingsBlock({
  title,
  description,
  children,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('rounded-xl border border-border bg-surface', className)}>
      <header className="border-b border-border px-5 py-4">
        <h2 className="text-md font-semibold text-ink-strong">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </header>
      <div className="flex flex-col gap-5 p-5">{children}</div>
    </section>
  );
}

export function SettingRow({
  label,
  hint,
  children,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-0.5 sm:max-w-xs">
        <span className="text-sm font-medium text-ink">{label}</span>
        {hint && <span className="text-xs leading-relaxed text-muted">{hint}</span>}
      </div>
      <div className="shrink-0 sm:min-w-56">{children}</div>
    </div>
  );
}
