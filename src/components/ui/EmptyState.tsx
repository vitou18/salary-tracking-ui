import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Icon, type IconProps } from './Icon';

export interface EmptyStateProps {
  icon?: IconProps['name'];
  title: string;
  children?: ReactNode;
  /** The next step: "Set up your income", "Add spending". */
  action?: ReactNode;
  className?: string;
}

/** Nothing to show yet. Always says what to do next, never just "No data". */
export function EmptyState({
  icon = 'wallet',
  title,
  children,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-4 py-10 text-center', className)}>
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-tile bg-primary-tint text-primary">
        <Icon name={icon} size={24} />
      </span>
      <p className="mt-4 text-h2 text-ink">{title}</p>
      {children && <div className="mt-1 max-w-sm text-body text-muted">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
