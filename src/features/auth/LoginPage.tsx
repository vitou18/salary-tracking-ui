import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { ApiError } from '@/api/errors';
import { AlertBanner, Button, Input, PasswordInput } from '@/components/ui';
import { formErrorMessage } from '@/lib/formErrors';
import { BrandMark } from '@/layouts/BrandMark';
import { login } from './api';
import { AuthFooter } from './AuthHeader';
import { emailField } from './schemas';
import { useSignedIn } from './session';

export function LoginPage() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const signedIn = useSignedIn();

  // Login checks only that something was typed: applying the password rules here would tell
  // an attacker which guesses are even possible (docs/api/auth.md §3).
  const schema = useMemo(
    () =>
      z.object({
        email: emailField(t),
        password: z.string().min(1, t('auth.errors.passwordRequired')),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (me) => signedIn(me, params.get('next') ?? '/'),
  });

  // INVALID_CREDENTIALS is shown exactly as the API words it: it never says which was wrong.
  const failure =
    mutation.error instanceof ApiError && mutation.error.code === 'INVALID_CREDENTIALS'
      ? mutation.error.message
      : mutation.error && formErrorMessage(mutation.error, t);

  const notice = params.get('expired')
    ? t('auth.login.expired')
    : params.get('reset')
      ? t('auth.login.resetDone')
      : null;

  return (
    <>
      <header className="flex flex-col items-center text-center lg:items-start lg:text-left">
        {/* On a desktop the panel beside the form already shows the wallet. */}
        <BrandMark className="lg:hidden" />
        <h1 className="mt-6 text-[28px] font-bold leading-9 text-ink lg:mt-0">
          {t('auth.login.title')}
        </h1>
        <p className="mt-2 text-[15px] text-muted">{t('auth.login.subtitle')}</p>
      </header>

      {notice && <AlertBanner tone="info" title={notice} className="mt-6" />}

      <form
        noValidate
        className="mt-8 space-y-5 rounded-card border border-border bg-surface p-6 sm:p-8"
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      >
        <Input
          label={t('auth.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          icon="mail"
          placeholder={t('auth.login.emailPlaceholder')}
          error={form.formState.errors.email?.message}
          {...form.register('email')}
        />
        <PasswordInput
          label={t('auth.password')}
          autoComplete="current-password"
          icon="lock"
          placeholder={t('auth.login.passwordPlaceholder')}
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-body font-medium text-accent hover:underline">
            {t('auth.login.forgot')}
          </Link>
        </div>

        {failure && <AlertBanner tone="danger" role="alert" title={failure} />}

        <Button type="submit" size="lg" block loading={mutation.isPending}>
          {t('auth.login.submit')}
        </Button>
      </form>

      <AuthFooter text={t('auth.login.noAccount')} to="/register" link={t('auth.login.register')} />
    </>
  );
}
