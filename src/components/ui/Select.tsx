import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { FieldShell, type FieldProps } from './Field';
import { controlClasses, describedBy, useFieldIds } from './fieldUtils';
import { Icon } from './Icon';

export interface SelectProps
  extends FieldProps, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> {
  selectClassName?: string;
}

/** Native select, styled: the phone shows its own picker, keyboard and screen readers just work. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hideLabel, hint, error, className, selectClassName, id: idProp, children, ...rest },
  ref,
) {
  const ids = useFieldIds(idProp);
  return (
    <FieldShell {...ids} {...{ label, hideLabel, hint, error, className }}>
      <div className="relative flex items-center">
        <select
          ref={ref}
          {...rest}
          id={ids.id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy({ hint, error }, ids, rest['aria-describedby'])}
          className={cn(controlClasses(!!error), 'h-12 appearance-none pr-11', selectClassName)}
        >
          {children}
        </select>
        <Icon name="chevron-down" className="pointer-events-none absolute right-4 text-ink" />
      </div>
    </FieldShell>
  );
});
