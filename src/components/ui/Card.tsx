import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Card heading (h2): "Where your money goes". */
  title?: ReactNode;
  /** Small text at the right of the heading ("avg $15.17/day") or a link ("Report"). */
  action?: ReactNode;
  /** Line under the heading ("Tap a category to see what you spent on"). */
  subtitle?: ReactNode;
  /** primary: the one card a page leads with (Remaining this month), edged in the accent. */
  tone?: 'default' | 'primary';
  /** none: the content runs to the edges, such as a table or a list of rows. */
  padding?: 'default' | 'none';
  as?: 'section' | 'div' | 'article';
}

export function Card({
  title,
  action,
  subtitle,
  tone = 'default',
  padding = 'default',
  as: Tag = 'section',
  className,
  children,
  ...rest
}: CardProps) {
  const head = (title || action) && (
    <div
      className={cn(
        'flex items-baseline justify-between gap-3',
        padding === 'none' && 'px-card pt-card lg:px-card-lg lg:pt-card-lg',
      )}
    >
      {title && <h2 className="text-h2 text-ink">{title}</h2>}
      {action && <div className="shrink-0 text-body text-muted">{action}</div>}
    </div>
  );
  return (
    <Tag
      className={cn(
        'rounded-card',
        // Never a yellow fill: the design keeps yellow for actions and headline numbers.
        'border bg-surface text-ink shadow-card',
        tone === 'primary' ? 'border-primary/50' : 'border-border',
        padding === 'default' && 'p-card lg:p-card-lg',
        className,
      )}
      {...rest}
    >
      {head}
      {subtitle && (
        <p
          className={cn(
            'mt-0.5 text-body text-muted',
            padding === 'none' && 'px-card lg:px-card-lg',
          )}
        >
          {subtitle}
        </p>
      )}
      {(title || action || subtitle) && children ? (
        <div className="mt-4">{children}</div>
      ) : (
        children
      )}
    </Tag>
  );
}
