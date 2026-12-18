import { useTranslation } from 'react-i18next';
import type en from '@/i18n/en.json';

type PageKey = keyof typeof en.pages;

/** Stands in for a screen until its module's slice is built. */
export function Placeholder({ title, module }: { title: PageKey; module: string }) {
  const { t } = useTranslation();
  return (
    <section>
      <h1 className="text-h1 text-ink">{t(`pages.${title}`)}</h1>
      <p className="mt-2 text-body text-muted">{t('placeholder.comingIn', { module })}</p>
    </section>
  );
}
