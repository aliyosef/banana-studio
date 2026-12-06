import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'neutral' | 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

const tones: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-muted border-border',
  primary: 'bg-primary-wash text-primary-text border-transparent',
  accent: 'bg-accent-wash text-accent-text border-transparent',
  success: 'bg-success-wash text-success border-transparent',
  warning: 'bg-warning-wash text-warning border-transparent',
  danger: 'bg-danger-wash text-danger border-transparent',
  info: 'bg-info-wash text-info border-transparent',
};

export function Badge({
  children,
  tone = 'neutral',
  className,
  dot,
  icon,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
  dot?: boolean;
  icon?: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        tones[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {icon}
      {children}
    </span>
  );
}
