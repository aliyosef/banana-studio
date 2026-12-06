import { useTranslation } from 'react-i18next';
import { Moon, Sun } from 'lucide-react';
import { SettingsBlock, SettingRow } from './SettingsBlock';
import { Segmented } from '@/components/ui/Segmented';
import { Input } from '@/components/ui/Input';
import { usePreferences, type Theme } from '@/store/preferences';
import { useAuth } from '@/store/auth';
import type { Lang } from '@/i18n';

export function GeneralSection() {
  const { t } = useTranslation();
  const { theme, setTheme, lang, setLang } = usePreferences();
  const user = useAuth((s) => s.user);

  return (
    <div className="flex flex-col gap-6">
      <SettingsBlock title={t('settings.general.appearance')}>
        <SettingRow label={t('settings.general.theme')} hint={t('settings.general.themeHint')}>
          <Segmented<Theme>
            value={theme}
            onChange={setTheme}
            ariaLabel={t('settings.general.theme')}
            options={[
              { value: 'light', label: <span className="inline-flex items-center gap-1.5"><Sun className="size-3.5" />{t('theme.light')}</span> },
              { value: 'dark', label: <span className="inline-flex items-center gap-1.5"><Moon className="size-3.5" />{t('theme.dark')}</span> },
            ]}
          />
        </SettingRow>
        <SettingRow label={t('settings.general.language')} hint={t('settings.general.languageHint')}>
          <Segmented<Lang>
            value={lang}
            onChange={setLang}
            ariaLabel={t('settings.general.language')}
            options={[
              { value: 'en', label: 'English' },
              { value: 'ar', label: 'العربية' },
            ]}
          />
        </SettingRow>
      </SettingsBlock>

      <SettingsBlock title={t('settings.general.profile')}>
        <SettingRow label={t('settings.general.displayName')}>
          <Input value={user?.name ?? ''} readOnly />
        </SettingRow>
        <SettingRow label={t('auth.email')}>
          <Input value={user?.email ?? ''} readOnly dir="ltr" />
        </SettingRow>
      </SettingsBlock>
    </div>
  );
}
