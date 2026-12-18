import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface StatCardProps {
  /** "Remaining this month", "Income". */
  label: string;
  /** Already formatted: "$137.60". The component never does money maths. */
  value: string;
  /** "18 days left". */
  sub?: ReactNode;
  /** primary: "Left" on the report; warning: over the limit. */
  valueTone?: 'default' | 'primary' | 'warning';
  /** lg: the sheet's stat card; sm: the report's three-up row. */
  size?: 'sm' | 'lg';
  className?: string;
}

/** Label above a big number. A <dl> pair, so screen readers read "Income, $350.00". */
export function StatCard({
  label,
  value,
  sub,
  valueTone = 'default',
  size = 'lg',
  className,
}: StatCardProps) {
  return (
    <dl
      className={cn(
        'min-w-0 rounded-card border border-border bg-surface shadow-card',
        size === 'lg' ? 'p-card' : 'px-4 py-3.5',
        className,
      )}
    >
      <dt
        className={cn(
          'truncate text-muted',
          size === 'lg' ? 'text-body' : 'text-label font-normal',
        )}
      >
        {label}
      </dt>
      <dd
        className={cn(
          'num mt-1 truncate font-bold',
          size === 'lg' ? 'text-[30px] leading-9' : 'text-[18px] leading-6',
          valueTone === 'primary' && 'text-primary',
          valueTone === 'warning' && 'text-warning',
          valueTone === 'default' && 'text-ink',
        )}
      >
        {value}
      </dd>
      {sub && <dd className="mt-0.5 text-label font-normal text-muted">{sub}</dd>}
    </dl>
  );
}
