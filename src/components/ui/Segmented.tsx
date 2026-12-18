import { useId } from 'react';
import { cn } from '@/lib/cn';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  /** Names the group for screen readers ("Daily limit"). */
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}

/**
 * Pick one of a few (Auto · Custom, USD · KHR). Native radios underneath, so arrow keys move
 * the choice and screen readers announce "1 of 2".
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
  className,
}: SegmentedProps<T>) {
  const name = useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn('inline-flex rounded-control bg-subtle p-1', className)}
    >
      {options.map((option) => (
        <label key={option.value} className="relative flex-1">
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            disabled={disabled}
            onChange={() => onChange(option.value)}
            className="peer sr-only"
          />
          <span
            className={cn(
              'flex h-9 cursor-pointer items-center justify-center whitespace-nowrap rounded-[9px] px-5 text-body font-semibold text-ink/65 transition-colors',
              'peer-checked:bg-surface peer-checked:text-ink peer-checked:shadow-card',
              'peer-focus-visible:ring-2 peer-focus-visible:ring-primary',
              'peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
            )}
          >
            {option.label}
          </span>
        </label>
      ))}
    </div>
  );
}
