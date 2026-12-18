import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface FieldProps {
  label: string;
  /** Keep the label for screen readers but do not draw it (a search box with a visible icon). */
  hideLabel?: boolean;
  hint?: string;
  /** A message turns the field red, sets aria-invalid and is read out with the field. */
  error?: string;
  className?: string;
}

export function FieldShell({
  id,
  hintId,
  errorId,
  label,
  hideLabel,
  hint,
  error,
  className,
  children,
}: FieldProps & { id: string; hintId: string; errorId: string; children: ReactNode }) {
  return (
    <div className={cn('flex flex-col', className)}>
      <label
        htmlFor={id}
        className={cn('mb-1.5 text-body font-medium text-ink', hideLabel && 'sr-only')}
      >
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-label font-normal text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-label font-normal text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
