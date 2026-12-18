import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
}

/** Native checkbox, drawn as the sheet's teal box. Works with React Hook Form's `register`. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, className, disabled, ...rest },
  ref,
) {
  return (
    <label
      className={cn(
        'inline-flex cursor-pointer select-none items-center gap-2.5 text-body text-ink',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      <span className="relative inline-flex h-5 w-5 shrink-0">
        <input
          ref={ref}
          type="checkbox"
          disabled={disabled}
          className={cn(
            'peer h-5 w-5 cursor-pointer appearance-none rounded-[5px] border-2 border-border bg-surface transition-colors',
            'checked:border-primary checked:bg-primary disabled:cursor-not-allowed',
          )}
          {...rest}
        />
        <Icon
          name="check"
          size={16}
          className="pointer-events-none absolute left-0.5 top-0.5 hidden text-on-primary peer-checked:block"
        />
      </span>
      {label}
    </label>
  );
});
