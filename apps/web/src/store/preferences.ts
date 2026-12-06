import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import i18n, { type Lang } from '@/i18n';

export type Theme = 'dark' | 'light';

interface PreferencesState {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set, get) => ({
      theme:
        (document.documentElement.dataset.theme as Theme | undefined) ?? 'dark',
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        set({ theme: next });
      },
      lang: (i18n.resolvedLanguage as Lang) ?? 'en',
      setLang: (lang) => {
        void i18n.changeLanguage(lang);
        set({ lang });
      },
      toggleLang: () => {
        const next = get().lang === 'ar' ? 'en' : 'ar';
        void i18n.changeLanguage(next);
        set({ lang: next });
      },
    }),
    {
      name: 'bs.preferences',
      // theme + lang already mirrored to their own keys by the inline script /
      // i18n detector; persisting here keeps the store authoritative.
      partialize: (s) => ({ theme: s.theme, lang: s.lang }),
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme);
      },
    },
  ),
);
