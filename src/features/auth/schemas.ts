import type { TFunction } from 'i18next';
import { z } from 'zod';

/** Rules shared by the auth forms. Messages come from the translation files. */
export const emailField = (t: TFunction) =>
  z
    .string()
    .trim()
    .min(1, t('auth.errors.emailRequired'))
    .pipe(z.email(t('auth.errors.emailInvalid')));

/**
 * A new password: the API's rules (docs/api/auth.md §3). Length only, no composition rules.
 * "Must not contain the email's local part" is left to the API, which says it as a field error.
 */
export const newPasswordField = (t: TFunction) =>
  z
    .string()
    .min(12, t('auth.errors.passwordShort'))
    .max(256, t('auth.errors.passwordLong'))
    .refine((v) => v.trim() !== '', t('auth.errors.passwordBlank'));
