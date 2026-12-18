import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { FieldShell, type FieldProps } from './Field';
import { controlClasses, describedBy, useFieldIds } from './fieldUtils';

export interface TextareaProps
  extends FieldProps, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> {
  textareaClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hideLabel, hint, error, className, textareaClassName, id: idProp, rows = 2, ...rest },
  ref,
) {
  const ids = useFieldIds(idProp);
  return (
    <FieldShell {...ids} {...{ label, hideLabel, hint, error, className }}>
      <textarea
        ref={ref}
        {...rest}
        id={ids.id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy({ hint, error }, ids, rest['aria-describedby'])}
        className={cn(controlClasses(!!error), 'min-h-[76px] resize-y py-3', textareaClassName)}
      />
    </FieldShell>
  );
});
