import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string;
  selected?: boolean;
  /** A category colour (hex from the API) drawn as a dot before the label. */
  color?: string;
  /** Drawn instead of the colour dot: a category's icon (CategoryMark). */
  mark?: ReactNode;
}

/** Filter chip and threshold pill. A toggle button: screen readers hear "pressed". */
export function Chip({
  label,
  selected = false,
  color,
  mark,
  className,
  type = 'button',
  ...rest
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        'inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-pill border px-4 text-body transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        selected
          ? 'border-primary bg-primary-tint font-medium text-primary'
          : 'border-border bg-surface text-ink hover:bg-subtle',
        className,
      )}
      {...rest}
    >
      {mark ??
        (color && (
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-sm"
            style={{ background: color }}
          />
        ))}
      {label}
    </button>
  );
}
