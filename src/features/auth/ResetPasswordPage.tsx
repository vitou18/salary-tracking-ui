import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { ApiError } from '@/api/errors';
import { AlertBanner, Button, buttonClasses, EmptyState, PasswordInput } from '@/components/ui';
import { applyFieldErrors, formErrorMessage } from '@/lib/formErrors';
import { resetPassword } from './api';
import { AuthHeader } from './AuthHeader';
import { newPasswordField } from './schemas';

/** Reached from the email link: /reset-password?token=… (docs/api/auth.md §2). */
export function ResetPasswordPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const schema = useMemo(
    () =>
      z
        .object({ password: newPasswordField(t), confirmPassword: z.string() })
        .refine((v) => v.password === v.confirmPassword, {
          path: ['confirmPassword'],
          message: t('auth.errors.mismatch'),
        }),
    [t],
  );
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const mutation = useMutation({
    mutationFn: (v: Values) => resetPassword(token ?? '', v.password),
    // Every session of the account is gone now, this one included: start clean at Log in.
    onSuccess: () => {
      queryClient.clear();
      navigate('/login?reset=1', { replace: true });
    },
    onError: (error) => applyFieldErrors(error, form.setError, ['password']),
  });

  if (!token) {
    return (
      <>
        <AuthHeader title={t('auth.reset.title')} />
        <EmptyState
          icon="lock"
          title={t('auth.reset.missingToken')}
          action={
            <Link to="/forgot-password" className={buttonClasses({ variant: 'tonal' })}>
              {t('auth.reset.newLink')}
            </Link>
          }
        >
          {t('auth.reset.missingTokenBody')}
        </EmptyState>
      </>
    );
  }

  // One answer for unknown, expired and used tokens: offer a new link, don't explain which.
  const badToken =
    mutation.error instanceof ApiError && mutation.error.code === 'INVALID_CREDENTIALS';
  const otherError =
    mutation.error &&
    !badToken &&
    !(mutation.error instanceof ApiError && mutation.error.details.length);

  return (
    <>
      <AuthHeader title={t('auth.reset.title')} subtitle={t('auth.reset.subtitle')} />
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
      >
        <PasswordInput
          label={t('auth.newPassword')}
          autoComplete="new-password"
          hint={t('auth.passwordHint')}
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <PasswordInput
          label={t('auth.confirmPassword')}
          autoComplete="new-password"
          error={form.formState.errors.confirmPassword?.message}
          {...form.register('confirmPassword')}
        />
        {badToken && (
          <AlertBanner
            tone="danger"
            role="alert"
            title={t('auth.reset.invalid')}
            action={
              <Link to="/forgot-password" className="font-semibold underline">
                {t('auth.reset.newLink')}
              </Link>
            }
          />
        )}
        {otherError && (
          <AlertBanner tone="danger" role="alert" title={formErrorMessage(mutation.error, t)} />
        )}
        <Button type="submit" size="lg" block loading={mutation.isPending}>
          {t('auth.reset.submit')}
        </Button>
      </form>
    </>
  );
}
