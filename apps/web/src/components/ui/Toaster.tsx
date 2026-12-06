import { Toaster as Sonner } from 'sonner';
import { usePreferences } from '@/store/preferences';

export function Toaster() {
  const { theme, lang } = usePreferences();
  return (
    <Sonner
      theme={theme}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      position="bottom-center"
      gap={8}
      offset={20}
      toastOptions={{
        classNames: {
          toast:
            '!bg-elevated !border-border !text-ink !rounded-md !shadow-[var(--shadow-md)] !font-sans',
          description: '!text-muted',
          actionButton: '!bg-primary !text-on-primary',
          cancelButton: '!bg-surface-2 !text-muted',
        },
      }}
    />
  );
}
