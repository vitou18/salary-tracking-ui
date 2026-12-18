import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { addMonths, compareMonths, formatMonth, type MonthKey } from '@/lib/month';
import { IconButton } from './Button';

export interface MonthSwitcherProps {
  value: MonthKey;
  onChange: (month: MonthKey) => void;
  /** Earliest month that can be shown (the first month with data). */
  min?: MonthKey;
  /** Latest month; usually the current one, so the user cannot walk into the future. */
  max?: MonthKey;
  /** Full width with round buttons at the edges, as on the Monthly report. */
  block?: boolean;
  className?: string;
}

/** ‹ December 2026 ›. The month is announced when it changes. */
export function MonthSwitcher({ value, onChange, min, max, block, className }: MonthSwitcherProps) {
  const { t, i18n } = useTranslation();
  const prev = addMonths(value, -1);
  const next = addMonths(value, 1);
  const round = block ? 'rounded-full' : '';
  return (
    <div
      role="group"
      aria-label={t('month.label')}
      className={cn(
        'flex items-center gap-3',
        block ? 'w-full justify-between' : 'inline-flex',
        className,
      )}
    >
      <IconButton
        icon="back"
        label={t('month.previous')}
        disabled={min !== undefined && compareMonths(prev, min) < 0}
        onClick={() => onChange(prev)}
        className={round}
      />
      <p
        aria-live="polite"
        className={cn('num text-center text-[16px] font-semibold text-ink', !block && 'min-w-36')}
      >
        {formatMonth(value, i18n.language)}
      </p>
      <IconButton
        icon="next"
        label={t('month.next')}
        disabled={max !== undefined && compareMonths(next, max) > 0}
        onClick={() => onChange(next)}
        className={round}
      />
    </div>
  );
}
