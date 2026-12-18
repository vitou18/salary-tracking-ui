import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { buttonClasses } from '@/components/ui';

export function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="num text-display text-primary">{t('notFound.code')}</p>
      <h1 className="mt-2 text-h1 text-ink">{t('notFound.title')}</h1>
      <p className="mt-2 max-w-sm text-body text-muted">{t('notFound.body')}</p>
      <Link to="/" className={buttonClasses({ className: 'mt-6' })}>
        {t('notFound.back')}
      </Link>
    </main>
  );
}
