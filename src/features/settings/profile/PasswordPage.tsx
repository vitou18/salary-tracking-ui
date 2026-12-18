import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ApiError } from '@/api/errors';
import { changePassword } from '@/api/me';
import { AlertBanner, Button, Card, PasswordInput } from '@/components/ui';
import { newPasswordField } from '@/features/auth/schemas';
import { applyFieldErrors, formErrorMessage } from '@/lib/formErrors';
import { queryKeys } from '@/lib/queryKeys';

/**
 * Settings › Change password (profile.md §4). The current password is asked even with a
 * session; on success this device stays signed in and every other one is signed out, and the
 * page says so.
 */
export function PasswordPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [done, setDone] = useState(false);

  const schema = useMemo(
    () =>
      z
        .object({
          currentPassword: z.string().min(1, t('password.currentRequired')),
          newPassword: newPasswordField(t),
          confirmPassword: z.string(),
        })
        .refine((v) => v.newPassword === v.confirmPassword, {
          path: ['confirmPassword'],
          message: t('auth.errors.mismatch'),
        })
        .refine((v) => v.newPassword !== v.currentPassword, {
          path: ['newPassword'],
          message: t('password.same'),
        }),
    [t],
  );
  type Values = z.infer<typeof schema>;
  const empty = { currentPassword: '', newPassword: '', confirmPassword: '' };
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty });

  const mutation = useMutation({
    mutationFn: (v: Values) => changePassword(v.currentPassword, v.newPassword),
    onSuccess: () => {
      form.reset(empty);
      setDone(true);
      void queryClient.invalidateQueries({ queryKey: queryKeys.sessions });
    },
    onError: (error) => {
      // Same answer as a failed login (401 INVALID_CREDENTIALS): it is the current password.
      if (error instanceof ApiError && error.code === 'INVALID_CREDENTIALS')
        form.setError('currentPassword', { type: 'server', message: t('password.wrong') });
      else applyFieldErrors(error, form.setError, ['newPassword', 'currentPassword']);
    },
  });

  const otherError =
    mutation.error &&
    !(mutation.error instanceof ApiError && mutation.error.code === 'INVALID_CREDENTIALS') &&
    !(mutation.error instanceof ApiError && mutation.error.details.length) &&
    formErrorMessage(mutation.error, t);

  const { errors } = form.formState;
  return (
    <form
      noValidate
      className="space-y-section"
      onSubmit={form.handleSubmit((v) => {
        setDone(false);
        mutation.mutate(v);
      })}
    >
      <p className="text-[15px] text-muted">{t('password.subtitle')}</p>
      <Card>
        <div className="space-y-5">
          <PasswordInput
            label={t('password.current')}
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...form.register('currentPassword')}
          />
          <PasswordInput
            label={t('auth.newPassword')}
            autoComplete="new-password"
            hint={t('auth.passwordHint')}
            error={errors.newPassword?.message}
            {...form.register('newPassword')}
          />
          <PasswordInput
            label={t('auth.confirmPassword')}
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...form.register('confirmPassword')}
          />
        </div>
      </Card>
      {otherError && <AlertBanner tone="danger" role="alert" title={otherError} />}
      {done && (
        <AlertBanner tone="info" role="status" title={t('password.changed')}>
          {t('password.othersSignedOut')}
        </AlertBanner>
      )}
      <Button type="submit" size="lg" loading={mutation.isPending}>
        {t('password.submit')}
      </Button>
    </form>
  );
}
