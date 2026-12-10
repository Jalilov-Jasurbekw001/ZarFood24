import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { useLocaleStore } from '../store/locale';
import { ru } from './ru';
import { uz } from './uz';

void i18n.use(initReactI18next).init({
  resources: {
    uz: { translation: uz },
    ru: { translation: ru },
  },
  lng: useLocaleStore.getState().locale,
  fallbackLng: 'uz',
  // i18next v27: `initImmediate` o'rniga `initAsync` (sinxron init).
  initAsync: false,
  interpolation: {
    prefix: '{',
    suffix: '}',
    escapeValue: false,
  },
});

/** Til store orqali o'zgarsa (shu jumladan persist'dan tiklansa) — darhol qo'llanadi. */
useLocaleStore.subscribe((state) => {
  if (i18n.language !== state.locale) void i18n.changeLanguage(state.locale);
});

export default i18n;
