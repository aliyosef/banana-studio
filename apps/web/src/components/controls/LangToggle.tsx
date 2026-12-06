import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePreferences } from '@/store/preferences';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';

export function LangToggle({ className }: { className?: string }) {
  const { lang, toggleLang } = usePreferences();
  const { t } = useTranslation();

  return (
    <Tooltip content={t('lang.switch')}>
      <button
        type="button"
        onClick={toggleLang}
        aria-label={t('lang.switch')}
        className={cn(
          'inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-muted outline-none transition-colors',
          'hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring',
          className,
        )}
      >
        <Languages className="size-[18px]" />
        <span className="text-sm font-medium tabular-nums">
          {lang === 'ar' ? 'AR' : 'EN'}
        </span>
      </button>
    </Tooltip>
  );
}
