import type { TFunction } from 'i18next';
import i18n from '@/i18n';

/** Localized currency-ish cost (USD, but formatted to active locale). */
export function money(value: number): string {
  return new Intl.NumberFormat(i18n.resolvedLanguage ?? 'en', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function num(value: number): string {
  return new Intl.NumberFormat(i18n.resolvedLanguage ?? 'en').format(value);
}

/** Relative "x days ago" using the translation table for short forms. */
export function relativeDays(days: number, t: TFunction): string {
  if (days <= 0) return t('time.today');
  if (days === 1) return t('time.yesterday');
  if (days < 7) return t('time.daysAgo', { count: days });
  return t('time.weeksAgo', { count: Math.round(days / 7) });
}

/** Human-readable file size from bytes. */
export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(mb < 10 ? 1 : 0)} MB`;
}

/** Short localized date (e.g. "12 Aug"). */
export function shortDate(ts: number): string {
  return new Intl.DateTimeFormat(i18n.resolvedLanguage ?? 'en', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(ts));
}

/** Relative time from a past timestamp (ms). */
export function relativeFrom(ts: number, t: TFunction): string {
  const mins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (mins < 1) return t('time.now');
  if (mins < 60) return t('time.minsAgo', { count: mins });
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return t('time.hoursAgo', { count: hrs });
  return shortDate(ts);
}
