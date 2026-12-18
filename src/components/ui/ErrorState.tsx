import { useTranslation } from 'react-i18next';
import { ApiError } from '@/api/errors';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { Icon } from './Icon';

export interface ErrorStateProps {
  /** Whatever the query threw. An ApiError gives a better message and a reference. */
  error?: unknown;
  /** Shows "Try again"; usually the query's `refetch`. */
  onRetry?: () => void;
  title?: string;
  className?: string;
}

/**
 * A load failed. Says why in plain words, offers a retry, and shows the API's request id so a
 * report can be matched to the API's logs (docs/api/auth.md §4).
 */
export function ErrorState({ error, onRetry, title, className }: ErrorStateProps) {
  const { t } = useTranslation();
  const apiError = error instanceof ApiError ? error : undefined;
  const message =
    apiError?.code === 'NETWORK_ERROR'
      ? t('errors.network')
      : apiError?.status === 503
        ? t('errors.unavailable')
        : t('errors.generic');

  return (
    <div
      role="alert"
      className={cn('flex flex-col items-center px-4 py-10 text-center', className)}
    >
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-tile bg-danger-tint text-danger">
        <Icon name="alert" size={24} />
      </span>
      <p className="mt-4 text-h2 text-ink">{title ?? t('errors.title')}</p>
      <p className="mt-1 max-w-sm text-body text-muted">{message}</p>
      {apiError?.requestId && (
        <p className="num mt-2 text-label font-normal text-muted">
          {t('errors.reference', { id: apiError.requestId })}
        </p>
      )}
      {onRetry && (
        <Button variant="secondary" className="mt-5" onClick={onRetry}>
          {t('errors.retry')}
        </Button>
      )}
    </div>
  );
}
