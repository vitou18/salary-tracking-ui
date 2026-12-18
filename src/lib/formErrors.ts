import type { TFunction } from 'i18next';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/api/errors';

/**
 * A 422/409 from the API names the field (`details[].field`) and says what is wrong as a
 * sentence meant to be shown as-is (docs/api/auth.md §3). Put each on its field.
 * Returns true when at least one landed, so the caller can skip a form-level message.
 */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): boolean {
  if (!(error instanceof ApiError)) return false;
  let applied = false;
  for (const { field, issue } of error.details) {
    if ((fields as readonly string[]).includes(field)) {
      setError(field as Path<T>, { type: 'server', message: issue });
      applied = true;
    }
  }
  return applied;
}

/** One line for the top of a form when the failure is not about a single field. */
export function formErrorMessage(error: unknown, t: TFunction): string {
  if (error instanceof ApiError) {
    if (error.code === 'RATE_LIMITED') return t('auth.errors.rateLimited');
    if (error.code === 'NETWORK_ERROR') return t('errors.network');
    if (error.status === 503) return t('errors.unavailable');
  }
  return t('auth.errors.generic');
}
