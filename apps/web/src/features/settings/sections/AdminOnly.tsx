import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldAlert, AlertTriangle } from 'lucide-react';
import { SettingsBlock } from './SettingsBlock';
import { ErrorState } from '@/components/ui/States';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { isForbidden } from '@/lib/hooks/settings';

/**
 * Studio-wide settings are admin-only on the API. Rendering the raw 403 as a
 * failed load would tell a member their connection is broken, so split the
 * three outcomes apart: not allowed, still loading, actually broken.
 */
export function AdminGate({
  title,
  error,
  isLoading,
  ready,
  children,
  onRetry,
}: {
  title: string;
  error: unknown;
  isLoading: boolean;
  ready: boolean;
  children: ReactNode;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();

  if (isForbidden(error)) {
    return (
      <SettingsBlock title={title}>
        <EmptyState
          icon={<ShieldAlert className="size-6" />}
          title={t('settings.adminOnly.title')}
          body={t('settings.adminOnly.body')}
        />
      </SettingsBlock>
    );
  }

  if (error) {
    return (
      <SettingsBlock title={title}>
        <ErrorState onRetry={onRetry} />
      </SettingsBlock>
    );
  }

  if (isLoading || !ready) {
    return (
      <SettingsBlock title={title}>
        <Skeleton className="h-10 rounded-md" />
        <Skeleton className="h-10 rounded-md" />
        <Skeleton className="h-10 rounded-md" />
      </SettingsBlock>
    );
  }

  return <>{children}</>;
}

/**
 * A secret is stored but the server can no longer decrypt it, which means
 * ENCRYPTION_KEY changed. Silence here looks like "a key is configured" while
 * every call using it fails, so say what happened and what fixes it.
 */
export function UndecryptableNotice({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-md bg-warning-wash px-3 py-2 text-xs leading-relaxed text-warning">
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
