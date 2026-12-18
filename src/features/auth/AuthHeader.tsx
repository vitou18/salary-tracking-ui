import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/ui';

/** Register, Forgot and Reset: round back button, then a left-aligned title (Register design). */
export function AuthHeader({
  title,
  subtitle,
  back = '/login',
}: {
  title: string;
  subtitle?: string;
  back?: string;
}) {
  const { t } = useTranslation();
  return (
    <header className="mb-6">
      <Link
        to={back}
        aria-label={t('common.back')}
        className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface text-ink hover:bg-subtle"
      >
        <Icon name="back" />
      </Link>
      <h1 className="mt-6 text-[28px] font-bold leading-9 text-ink">{title}</h1>
      {subtitle && <p className="mt-2 text-[15px] leading-6 text-muted">{subtitle}</p>}
    </header>
  );
}

/** "Don't have an account? Register" at the foot of the form. */
export function AuthFooter({ text, to, link }: { text: string; to: string; link: string }) {
  return (
    <p className="mt-10 text-center text-[15px] text-muted">
      {text}{' '}
      <Link to={to} className="font-semibold text-primary hover:underline">
        {link}
      </Link>
    </p>
  );
}
