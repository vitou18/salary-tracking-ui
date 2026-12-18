import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FieldShell, type FieldProps } from './Field';
import { controlClasses, describedBy, useFieldIds } from './fieldUtils';
import { Icon } from './Icon';
import type { IconName } from './icons';

export interface InputProps
  extends FieldProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix' | 'className'> {
  /** Short text before the value, such as the currency sign: `$` or `៛`. */
  prefix?: string;
  /** Something inside the right edge, such as the show-password IconButton. */
  suffix?: ReactNode;
  inputClassName?: string;
  /** An icon inside the left edge, such as the search glass. */
  icon?: IconName;
  /** lg: the big amount field (Default monthly income, Add spending). */
  inputSize?: 'md' | 'lg';
}

/** Text input with label, hint and error (the sheet's Name, Amount, Email (error), Search). */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hideLabel,
    hint,
    error,
    className,
    inputClassName,
    prefix,
    suffix,
    icon,
    inputSize = 'md',
    id: idProp,
    type = 'text',
    ...rest
  },
  ref,
) {
  const ids = useFieldIds(idProp);
  return (
    <FieldShell {...ids} {...{ label, hideLabel, hint, error, className }}>
      <div className="relative flex items-center">
        {prefix && (
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute left-4 font-semibold',
              inputSize === 'lg' ? 'left-5 text-[28px] text-muted' : 'text-[16px] text-ink',
            )}
          >
            {prefix}
          </span>
        )}
        {icon && <Icon name={icon} className="pointer-events-none absolute left-4 text-muted" />}
        <input
          ref={ref}
          {...rest}
          id={ids.id}
          type={type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy({ hint, error }, ids, rest['aria-describedby'])}
          className={cn(
            controlClasses(!!error),
            inputSize === 'lg' ? 'num h-16 text-[28px] font-bold' : 'h-12',
            prefix && (inputSize === 'lg' ? 'pl-12' : 'pl-9 font-semibold'),
            icon && 'pl-12',
            suffix && 'pr-12',
            inputClassName,
          )}
        />
        {suffix && <span className="absolute right-1 flex items-center">{suffix}</span>}
      </div>
    </FieldShell>
  );
});
