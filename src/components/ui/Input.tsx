import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FieldShell, type FieldProps } from './Field';
import { controlClasses, describedBy, useFieldIds } from './fieldUtils';

export interface InputProps
  extends FieldProps, Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix' | 'className'> {
  /** Short text before the value, such as the currency sign: `$` or `៛`. */
  prefix?: string;
  /** Something inside the right edge, such as the show-password IconButton. */
  suffix?: ReactNode;
  inputClassName?: string;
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
            className="pointer-events-none absolute left-4 text-[16px] font-semibold text-ink"
          >
            {prefix}
          </span>
        )}
        <input
          ref={ref}
          {...rest}
          id={ids.id}
          type={type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy({ hint, error }, ids, rest['aria-describedby'])}
          className={cn(
            controlClasses(!!error),
            'h-12',
            prefix && 'pl-9 font-semibold',
            suffix && 'pr-12',
            inputClassName,
          )}
        />
        {suffix && <span className="absolute right-1 flex items-center">{suffix}</span>}
      </div>
    </FieldShell>
  );
});
