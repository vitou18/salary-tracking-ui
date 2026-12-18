import { useId } from 'react';
import { cn } from '@/lib/cn';
import type { FieldProps } from './Field';

/** Wiring shared by Input, Select and Textarea: ids, label, hint, error. */
export function useFieldIds(idProp?: string) {
  const auto = useId();
  const id = idProp ?? auto;
  return { id, hintId: `${id}-hint`, errorId: `${id}-error` };
}

export function describedBy(
  { hint, error }: Pick<FieldProps, 'hint' | 'error'>,
  ids: { hintId: string; errorId: string },
  extra?: string,
): string | undefined {
  return [extra, hint && ids.hintId, error && ids.errorId].filter(Boolean).join(' ') || undefined;
}

/** The box every text control shares: 48 px, 12 px radius, primary ring on focus, red on error. */
export const controlClasses = (invalid: boolean) =>
  cn(
    'w-full rounded-control border bg-surface px-4 text-[16px] text-ink placeholder:text-muted',
    'transition-colors focus:outline-none focus:ring-2 focus:ring-offset-0',
    'disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted',
    invalid
      ? 'border-danger focus:border-danger focus:ring-danger/25'
      : 'border-border focus:border-primary focus:ring-primary/25',
  );
