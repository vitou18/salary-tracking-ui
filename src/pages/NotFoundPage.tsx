import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="num text-display text-primary">{t('notFound.code')}</p>
      <h1 className="mt-2 text-h1 text-ink">{t('notFound.title')}</h1>
      <p className="mt-2 max-w-sm text-body text-muted">{t('notFound.body')}</p>
      <Link
        to="/"
        className="mt-6 inline-flex h-control items-center rounded-control bg-primary px-5 text-body font-semibold text-on-primary hover:bg-primary/90"
      >
        {t('notFound.back')}
      </Link>
    </main>
  );
}
