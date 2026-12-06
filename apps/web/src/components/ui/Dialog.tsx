import * as RDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const DialogRoot = RDialog.Root;
export const DialogTrigger = RDialog.Trigger;
export const DialogClose = RDialog.Close;

export function DialogContent({
  children,
  title,
  description,
  className,
  size = 'md',
}: {
  children: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const { t } = useTranslation();
  const widths = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' };
  return (
    <RDialog.Portal>
      <RDialog.Overlay
        className="fixed inset-0 z-[var(--z-modal-backdrop)] bg-[var(--overlay)] backdrop-blur-[2px]
          data-[state=open]:animate-[fade-in_180ms_var(--ease-out)]"
      />
      <RDialog.Content
        className={cn(
          // Physical centering only — a screen-centered modal is direction-agnostic.
          // Mixing logical `inset-inline` with physical `left`/`translate-x` made the
          // box paint off-center then snap back in RTL.
          'fixed left-1/2 top-1/2 z-[var(--z-modal)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2',
          'rounded-xl border border-border bg-elevated p-6 shadow-[var(--shadow-lg)]',
          'data-[state=open]:animate-[dialog-in_220ms_var(--ease-out)] focus:outline-none',
          widths[size],
          className,
        )}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <RDialog.Title className="text-md font-semibold text-ink-strong">
              {title}
            </RDialog.Title>
            {description && (
              <RDialog.Description className="text-sm text-muted">
                {description}
              </RDialog.Description>
            )}
          </div>
          <RDialog.Close
            className="grid size-8 shrink-0 place-items-center rounded-md text-muted outline-none
              transition-colors hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={t('common.close')}
          >
            <X className="size-4" />
          </RDialog.Close>
        </div>
        {children}
      </RDialog.Content>
    </RDialog.Portal>
  );
}
