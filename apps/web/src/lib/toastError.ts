import { toast } from 'sonner';
import i18n from '@/i18n';
import { ApiError } from '@/lib/api';

/**
 * One place every failed mutation reports itself, so no write ever fails
 * silently. The server's message is shown when there is one (it names the
 * actual problem); otherwise the caller's localized fallback is used.
 */
export function toastError(err: unknown, fallbackKey = 'common.error'): void {
  const message = err instanceof ApiError || err instanceof Error ? err.message.trim() : '';
  toast.error(message || i18n.t(fallbackKey));
}

/** Ready-made `onError` handler for TanStack mutations. */
export function onMutationError(fallbackKey = 'common.error') {
  return (err: unknown) => toastError(err, fallbackKey);
}
