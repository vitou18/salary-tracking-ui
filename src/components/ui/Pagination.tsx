import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { IconButton } from './Button';
import { pageItems } from './paging';

export interface PaginationProps {
  /** 1-based, as the API counts. */
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
  className?: string;
}

/** The sheet's [1] [2]. Hidden when there is one page or none. */
export function Pagination({ page, pageCount, onChange, className }: PaginationProps) {
  const { t } = useTranslation();
  if (pageCount <= 1) return null;
  return (
    <nav aria-label={t('pagination.label')} className={cn('flex items-center gap-1.5', className)}>
      <IconButton
        icon="back"
        variant="ghost"
        label={t('pagination.previous')}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="h-10 w-10"
      />
      <ul className="flex items-center gap-1.5">
        {pageItems(page, pageCount).map((n, i) =>
          n === null ? (
            <li key={`gap-${i}`} aria-hidden="true" className="w-6 text-center text-muted">
              …
            </li>
          ) : (
            <li key={n}>
              <button
                type="button"
                onClick={() => onChange(n)}
                aria-label={t('pagination.page', { page: n })}
                aria-current={n === page ? 'page' : undefined}
                className={cn(
                  'num inline-flex h-10 min-w-10 items-center justify-center rounded-control px-2 text-body font-semibold transition-colors',
                  n === page
                    ? 'bg-primary text-on-primary'
                    : 'border border-border bg-surface text-ink hover:bg-subtle',
                )}
              >
                {n}
              </button>
            </li>
          ),
        )}
      </ul>
      <IconButton
        icon="next"
        variant="ghost"
        label={t('pagination.next')}
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
        className="h-10 w-10"
      />
    </nav>
  );
}
