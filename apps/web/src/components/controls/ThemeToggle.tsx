import { Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { usePreferences } from '@/store/preferences';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = usePreferences();
  const { t } = useTranslation();
  const isDark = theme === 'dark';

  return (
    <Tooltip content={isDark ? t('theme.light') : t('theme.dark')}>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={t('theme.toggle')}
        className={cn(
          'grid size-9 place-items-center rounded-md text-muted outline-none transition-colors',
          'hover:bg-surface-2 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring',
          className,
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={theme}
            initial={{ rotate: -40, opacity: 0, scale: 0.8 }}
            animate={{ rotate: 0, opacity: 1, scale: 1 }}
            exit={{ rotate: 40, opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {isDark ? <Moon className="size-[18px]" /> : <Sun className="size-[18px]" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </Tooltip>
  );
}
