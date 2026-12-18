import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { ApiError } from '@/api/errors';
import type { Currency, Language, Me } from '@/api/types';
import { AlertBanner, Button, Input, PasswordInput, Select } from '@/components/ui';
import { putIncomeSettings } from '@/features/settings/income/api';
import { applyFieldErrors, formErrorMessage } from '@/lib/formErrors';
import { CURRENCY_SIGN, parseAmountInput } from '@/lib/money';
import { register as registerAccount } from './api';
import { AuthFooter, AuthHeader } from './AuthHeader';
import { emailField, newPasswordField } from './schemas';
import { useSignedIn } from './session';

const CURRENCIES: Currency[] = ['USD', 'KHR'];

function browserTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

export function RegisterPage() {
  const { t, i18n } = useTranslation();
  const signedIn = useSignedIn();

  const schema = useMemo(
    () =>
      z
        .object({
          fullName: z.string().trim().min(1, t('auth.errors.nameRequired')).max(120),
          email: emailField(t),
          password: newPasswordField(t),
          confirmPassword: z.string(),
          income: z.string(),
          currency: z.enum(['USD', 'KHR']),
        })
        .superRefine((v, ctx) => {
          if (v.confirmPassword !== v.password)
            ctx.addIssue({
              code: 'custom',
              path: ['confirmPassword'],
              message: t('auth.errors.mismatch'),
            });
          if (v.income.trim() && parseAmountInput(v.income, v.currency) === null)
            ctx.addIssue({
              code: 'custom',
              path: ['income'],
              message: t(
                v.currency === 'USD'
                  ? 'auth.errors.amountInvalidUSD'
                  : 'auth.errors.amountInvalidKHR',
              ),
            });
        }),
    [t],
  );
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      income: '',
      currency: 'USD',
    },
  });
  const currency = useWatch({ control: form.control, name: 'currency' });
  const errors = form.formState.errors;

  const mutation = useMutation({
    mutationFn: async (v: Values): Promise<Me> => {
      const me = await registerAccount({
        fullName: v.fullName.trim(),
        email: v.email,
        password: v.password,
        defaultCurrency: v.currency,
        language: (i18n.language === 'km' ? 'km' : 'en') satisfies Language,
        timezone: browserTimezone(),
      });
      // The account exists and is signed in from here on. If saving the income fails, carry on:
      // the dashboard asks for it again ("Set up your income"), and resubmitting would be a 409.
      const amount = parseAmountInput(v.income, v.currency);
      if (amount !== null) {
        await putIncomeSettings({
          mode: 'fixed',
          payday: 1,
          defaults: [{ currency: v.currency, amount }],
        }).catch(() => undefined);
      }
      return me;
    },
    onSuccess: (me) => signedIn(me, '/'),
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'CONFLICT') {
        form.setError('email', { type: 'server', message: t('auth.register.emailTaken') });
        return;
      }
      applyFieldErrors(error, form.setError, ['fullName', 'email', 'password']);
    },
  });

  const emailTaken = mutation.error instanceof ApiError && mutation.error.code === 'CONFLICT';
  const formLevel =
    mutation.error &&
    !emailTaken &&
    !(mutation.error instanceof ApiError && mutation.error.details.length) &&
    formErrorMessage(mutation.error, t);

  return (
    <>
      <AuthHeader title={t('auth.register.title')} subtitle={t('auth.register.subtitle')} />
      <form
        noValidate
        className="space-y-5"
        onSubmit={form.handleSubmit((v) => mutation.mutate(v))}
      >
        <Input
          label={t('auth.fullName')}
          autoComplete="name"
          error={errors.fullName?.message}
          {...form.register('fullName')}
        />
        <div>
          <Input
            label={t('auth.email')}
            type="email"
            autoComplete="email"
            inputMode="email"
            error={errors.email?.message}
            {...form.register('email')}
          />
          {emailTaken && (
            <Link
              to="/login"
              className="mt-1 inline-block text-label font-semibold text-primary hover:underline"
            >
              {t('auth.register.emailTakenAction')}
            </Link>
          )}
        </div>
        <PasswordInput
          label={t('auth.password')}
          autoComplete="new-password"
          hint={t('auth.passwordHint')}
          error={errors.password?.message}
          {...form.register('password')}
        />
        <PasswordInput
          label={t('auth.confirmPassword')}
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...form.register('confirmPassword')}
        />

        <fieldset className="rounded-card border border-border bg-surface p-card">
          <legend className="sr-only">{t('auth.register.quickSetup')}</legend>
          <p aria-hidden="true" className="text-[16px] font-semibold text-ink">
            {t('auth.register.quickSetup')}{' '}
            <span className="font-normal text-muted">{t('auth.register.quickSetupNote')}</span>
          </p>
          <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
            <Input
              label={t('auth.register.income')}
              prefix={CURRENCY_SIGN[currency]}
              inputMode={currency === 'USD' ? 'decimal' : 'numeric'}
              placeholder={currency === 'USD' ? '350.00' : '1500000'}
              hint={t('auth.register.incomeHint')}
              error={errors.income?.message}
              {...form.register('income')}
            />
            <Select
              label={t('auth.register.currency')}
              selectClassName="w-32"
              {...form.register('currency')}
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {t(`currency.${c}`)}
                </option>
              ))}
            </Select>
          </div>
        </fieldset>

        {formLevel && <AlertBanner tone="danger" role="alert" title={formLevel} />}

        <Button type="submit" size="lg" block loading={mutation.isPending}>
          {t('auth.register.submit')}
        </Button>
      </form>
      <AuthFooter
        text={t('auth.register.haveAccount')}
        to="/login"
        link={t('auth.register.login')}
      />
    </>
  );
}
