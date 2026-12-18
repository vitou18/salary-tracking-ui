import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { AlertBanner, Button, buttonClasses, Input } from '@/components/ui';
import { formErrorMessage } from '@/lib/formErrors';
import { forgotPassword } from './api';
import { AuthHeader } from './AuthHeader';
import { emailField } from './schemas';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const schema = useMemo(() => z.object({ email: emailField(t) }), [t]);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '' },
  });
  const mutation = useMutation({ mutationFn: (v: { email: string }) => forgotPassword(v.email) });

  return (
    <>
      <AuthHeader title={t('auth.forgot.title')} subtitle={t('auth.forgot.subtitle')} />
      {mutation.isSuccess ? (
        // The API's own words: it never says whether the address has an account, so neither do we.
        <div className="space-y-6">
          <AlertBanner tone="info" title={t('auth.forgot.sent')}>
            {mutation.data}
          </AlertBanner>
          <Link
            to="/login"
            className={buttonClasses({ variant: 'secondary', size: 'lg', block: true })}
          >
            {t('auth.forgot.back')}
          </Link>
        </div>
      ) : (
        <form
          noValidate
          className="space-y-5"
          onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
        >
          <Input
            label={t('auth.email')}
            type="email"
            autoComplete="email"
            inputMode="email"
            error={form.formState.errors.email?.message}
            {...form.register('email')}
          />
          {mutation.isError && (
            <AlertBanner tone="danger" role="alert" title={formErrorMessage(mutation.error, t)} />
          )}
          <Button type="submit" size="lg" block loading={mutation.isPending}>
            {t('auth.forgot.submit')}
          </Button>
        </form>
      )}
    </>
  );
}
