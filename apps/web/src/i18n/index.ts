import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './locales/en.json';
import ar from './locales/ar.json';

export const SUPPORTED_LANGS = ['en', 'ar'] as const;
export type Lang = (typeof SUPPORTED_LANGS)[number];

export const dirFor = (lang: string): 'rtl' | 'ltr' => (lang === 'ar' ? 'rtl' : 'ltr');

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ar: { translation: ar },
    },
    fallbackLng: 'en',
    supportedLngs: SUPPORTED_LANGS as unknown as string[],
    nonExplicitSupportedLngs: true,
    interpolation: { escapeValue: false },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'bs.lang',
      caches: ['localStorage'],
    },
  });

/** Keep <html lang> + <html dir> synced with the active language. */
function applyDir(lang: string) {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = dirFor(lang);
}

applyDir(i18n.resolvedLanguage ?? 'en');
i18n.on('languageChanged', applyDir);

export default i18n;
