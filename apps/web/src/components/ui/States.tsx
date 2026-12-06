import { useTranslation } from 'react-i18next';
import { AlertTriangle } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { Button } from './Button';
import { Skeleton } from './Skeleton';
import { cn } from '@/lib/cn';

/**
 * Shown when a query fails. Without it a failed fetch is indistinguishable
 * from an empty list, and the page invites the user to "create your first X"
 * while their data is sitting safely on a server they just can't reach.
 */
export function ErrorState({
  onRetry,
  className,
}: {
  onRetry?: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={<AlertTriangle className="size-6" />}
      title={t('common.loadError.title')}
      body={t('common.loadError.body')}
      className={className}
      action={
        onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        )
      }
    />
  );
}

/** Placeholder cards while a list is loading, so the empty state never flashes. */
export function LoadingGrid({
  count = 6,
  className = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3',
  itemClassName = 'h-40 rounded-xl',
}: {
  count?: number;
  className?: string;
  itemClassName?: string;
}) {
  return (
    <div className={className} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={cn(itemClassName)} />
      ))}
    </div>
  );
}
