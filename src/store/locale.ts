import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Locale = 'uz' | 'ru';

type LocaleState = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
};

/**
 * i18n lazy import qilinadi: `locale` <-> `i18n` aylanma importi bo'lmasin.
 * `i18n` allaqachon yuklangan bo'lsa, promise darhol hal bo'ladi.
 */
function applyLanguage(locale: Locale): void {
  void import('../i18n').then((module) => module.default.changeLanguage(locale));
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: 'uz',

      setLocale: (locale) => {
        set({ locale });
        applyLanguage(locale);
      },
    }),
    {
      name: 'zf-locale',
      storage: createJSONStorage(() => AsyncStorage),
      // Saqlangan til bilan i18n'ni sinxronlash.
      onRehydrateStorage: () => (state) => {
        if (state) applyLanguage(state.locale);
      },
    },
  ),
);
