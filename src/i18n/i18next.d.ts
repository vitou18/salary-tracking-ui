import 'i18next';
import type en from './en.json';

// Typed keys: t('nav.dashbord') is a type error, and km.json must follow en.json.
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en };
  }
}
