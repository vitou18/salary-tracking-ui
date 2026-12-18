import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { Language } from '@/api/types';
import en from './en.json';
import km from './km.json';

export const LANGUAGES: Language[] = ['en', 'km'];

/** Before the profile loads, follow the browser. `GET /me` then sets the user's own choice. */
function initialLanguage(): Language {
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('km')
    ? 'km'
    : 'en';
}

i18n.on('languageChanged', (lng) => {
  if (typeof document !== 'undefined') document.documentElement.lang = lng;
});

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, km: { translation: km } },
  lng: initialLanguage(),
  fallbackLng: 'en',
  supportedLngs: LANGUAGES,
  interpolation: { escapeValue: false }, // React escapes already
  returnNull: false,
});

export default i18n;
