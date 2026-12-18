import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

/**
 * Plain table parts with the design's look (By category, recent spending on the web).
 * Compose them; there is no column config to learn.
 */
export function Table({
  caption,
  hideCaption = true,
  className,
  children,
}: {
  /** Names the table for screen readers. */
  caption: string;
  hideCaption?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('-mx-1 overflow-x-auto px-1', className)}>
      <table className="w-full border-collapse text-body">
        <caption className={cn('text-left text-h2 text-ink', hideCaption && 'sr-only')}>
          {caption}
        </caption>
        {children}
      </table>
    </div>
  );
}

export const THead = (p: HTMLAttributes<HTMLTableSectionElement>) => <thead {...p} />;
export const TBody = (p: HTMLAttributes<HTMLTableSectionElement>) => <tbody {...p} />;

export function Tr({ className, ...rest }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn('border-b border-border last:border-b-0', className)} {...rest} />;
}

type Align = { align?: 'left' | 'right'; numeric?: boolean };

export function Th({
  align = 'left',
  numeric,
  className,
  scope = 'col',
  ...rest
}: ThHTMLAttributes<HTMLTableCellElement> & Align) {
  return (
    <th
      scope={scope}
      className={cn(
        'whitespace-nowrap py-2 text-label font-normal text-muted',
        align === 'right' ? 'text-right' : 'text-left',
        numeric && 'num',
        'pr-4 last:pr-0',
        className,
      )}
      {...rest}
    />
  );
}

export function Td({
  align = 'left',
  numeric,
  className,
  ...rest
}: TdHTMLAttributes<HTMLTableCellElement> & Align) {
  return (
    <td
      className={cn(
        'py-3 pr-4 text-ink last:pr-0',
        align === 'right' ? 'text-right' : 'text-left',
        numeric && 'num whitespace-nowrap font-semibold',
        className,
      )}
      {...rest}
    />
  );
}
