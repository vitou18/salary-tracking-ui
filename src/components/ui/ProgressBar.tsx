import { cn } from '@/lib/cn';

export interface ProgressBarProps {
  /** Percent; may pass 100 (over budget). */
  value: number;
  /** Names the bar. Shown above it unless `hideLabel`. */
  label: string;
  hideLabel?: boolean;
  /** Show the percent at the right of the label row. */
  showValue?: boolean;
  /**
   * auto: primary, warning above 100 % (the sheet's "Transport budget 105%").
   * inverse: white on the primary card (Remaining this month).
   */
  tone?: 'auto' | 'inverse';
  /** A category colour (hex from the API) for the fill, used by "Where your money goes". */
  color?: string;
  className?: string;
}

export function ProgressBar({
  value,
  label,
  hideLabel = false,
  showValue = true,
  tone = 'auto',
  color,
  className,
}: ProgressBarProps) {
  const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
  const over = safe > 100;
  const percent = `${Math.round(safe)}%`;
  const fill = tone === 'inverse' ? 'bg-white' : color ? '' : over ? 'bg-warning' : 'bg-primary';

  return (
    <div className={className}>
      {!hideLabel && (
        <div className="mb-1.5 flex items-baseline justify-between gap-3 text-body">
          <span className={tone === 'inverse' ? 'text-white' : 'text-ink'}>{label}</span>
          {showValue && (
            <span
              className={cn(
                'num font-semibold',
                tone === 'inverse' ? 'text-white' : over ? 'text-warning' : 'text-ink',
              )}
            >
              {percent}
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, Math.round(safe))}
        aria-valuetext={percent}
        className={cn(
          'h-1.5 overflow-hidden rounded-pill',
          tone === 'inverse' ? 'bg-white/25' : 'bg-subtle',
        )}
      >
        <div
          className={cn('h-full rounded-pill transition-[width] duration-500', fill)}
          style={{ width: `${Math.min(100, safe)}%`, ...(color ? { background: color } : {}) }}
        />
      </div>
    </div>
  );
}
