import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { ApiError } from '@/api/errors';
import type { IncomeSettings } from '@/api/types';
import {
  AlertBanner,
  Button,
  Card,
  ErrorState,
  Input,
  Loading,
  Segmented,
  Select,
  Skeleton,
} from '@/components/ui';
import { useCurrency } from '@/hooks/useCurrency';
import { applyFieldErrors, formErrorMessage } from '@/lib/formErrors';
import { CURRENCY_SIGN, parseAmountInput } from '@/lib/money';
import { ordinalDay } from '@/lib/month';
import { queryKeys } from '@/lib/queryKeys';
import { getIncomeSettings, putIncomeSettings } from './api';
import { MonthsCard } from './MonthsCard';

const PAYDAYS = Array.from({ length: 28 }, (_, i) => i + 1);

/** Settings › Salary & income (design: "Settings › Salary & income"). */
export function IncomePage() {
  const { t } = useTranslation();
  const settings = useQuery({ queryKey: queryKeys.incomeSettings, queryFn: getIncomeSettings });

  return (
    <div className="max-w-2xl">
      <p className="text-[15px] text-muted">{t('income.subtitle')}</p>
      <div className="mt-5">
        {settings.isPending ? (
          <Loading className="space-y-section">
            <Skeleton className="h-12" />
            <Skeleton className="h-48 rounded-card" />
          </Loading>
        ) : settings.isError ? (
          <Card>
            <ErrorState error={settings.error} onRetry={() => void settings.refetch()} />
          </Card>
        ) : (
          <IncomeForm settings={settings.data} />
        )}
      </div>
    </div>
  );
}

function IncomeForm({ settings }: { settings: IncomeSettings }) {
  const { t, i18n } = useTranslation();
  const currency = useCurrency();
  const queryClient = useQueryClient();
  const current = settings.defaults.find((d) => d.currency === currency);

  const schema = useMemo(
    () =>
      z
        .object({
          mode: z.enum(['fixed', 'monthly']),
          amount: z.string(),
          payday: z.string(),
        })
        .superRefine((v, ctx) => {
          if (v.amount.trim() && parseAmountInput(v.amount, currency) === null)
            ctx.addIssue({
              code: 'custom',
              path: ['amount'],
              message: t(
                currency === 'USD'
                  ? 'auth.errors.amountInvalidUSD'
                  : 'auth.errors.amountInvalidKHR',
              ),
            });
        }),
    [t, currency],
  );
  type Values = z.infer<typeof schema>;
  const toValues = (s: IncomeSettings): Values => ({
    mode: s.mode,
    amount: s.defaults.find((d) => d.currency === currency)?.amount ?? '',
    payday: String(s.payday),
  });

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: toValues(settings),
  });
  const mode = useWatch({ control: form.control, name: 'mode' });

  const save = useMutation({
    mutationFn: async (v: Values) => {
      // PUT replaces the whole setting. Start from what is stored now so the other currency's
      // default (not shown on this screen) is sent back untouched (income.md §2).
      const latest = await getIncomeSettings();
      const amount = parseAmountInput(v.amount, currency);
      return putIncomeSettings({
        mode: v.mode,
        payday: Number(v.payday),
        defaults: [
          ...latest.defaults.filter((d) => d.currency !== currency),
          ...(amount === null ? [] : [{ currency, amount }]),
        ],
      });
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.incomeSettings, saved);
      void queryClient.invalidateQueries({ queryKey: queryKeys.income });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allDashboards });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allReports });
      form.reset(toValues(saved));
    },
    onError: (error) => {
      // The API points at `defaults.N.amount`; this form has one amount field.
      for (const d of error instanceof ApiError ? error.details : []) {
        if (d.field.startsWith('defaults.'))
          form.setError('amount', { type: 'server', message: d.issue });
      }
      applyFieldErrors(error, form.setError, ['payday']);
    },
  });

  const errors = form.formState.errors;
  const fieldErrorShown = !!errors.amount || !!errors.payday;

  return (
    <form
      noValidate
      className="space-y-section"
      onSubmit={form.handleSubmit((v) => save.mutate(v))}
    >
      <Controller
        control={form.control}
        name="mode"
        render={({ field }) => (
          <Segmented
            className="flex w-full"
            label={t('income.modeLabel')}
            value={field.value}
            onChange={field.onChange}
            options={[
              { value: 'fixed', label: t('income.fixed') },
              { value: 'monthly', label: t('income.monthly') },
            ]}
          />
        )}
      />

      <Card>
        <Input
          label={t('income.defaultLabel')}
          inputSize="lg"
          prefix={CURRENCY_SIGN[currency]}
          suffix={<span className="pr-4 text-body text-muted">{currency}</span>}
          inputMode={currency === 'USD' ? 'decimal' : 'numeric'}
          placeholder={currency === 'USD' ? '0.00' : '0'}
          hint={t('income.defaultHint', { currency })}
          error={errors.amount?.message}
          {...form.register('amount')}
        />
        <div className="mt-5 flex items-center justify-between gap-4">
          <div>
            {/* Visible twin of the select's own (screen-reader) label, as in the design's row. */}
            <p aria-hidden="true" className="text-[16px] text-ink">
              {t('income.payday')}
            </p>
            <p id="payday-hint" className="text-body text-muted">
              {t('income.paydayHint')}
            </p>
          </div>
          <Select
            label={t('income.payday')}
            hideLabel
            aria-describedby="payday-hint"
            selectClassName="w-32"
            error={errors.payday?.message}
            {...form.register('payday')}
          >
            {PAYDAYS.map((d) => (
              <option key={d} value={d}>
                {ordinalDay(d, i18n.language)}
              </option>
            ))}
          </Select>
        </div>
        {!current && settings.defaults.length > 0 && (
          <p className="mt-4 text-label font-normal text-muted">
            {t('income.currencyNote', { currency })}
          </p>
        )}
      </Card>

      {mode === 'monthly' && <MonthsCard currency={currency} />}

      {save.isError && !fieldErrorShown && (
        <AlertBanner tone="danger" role="alert" title={formErrorMessage(save.error, t)} />
      )}

      <div className="flex items-center gap-4">
        <Button type="submit" size="lg" className="w-full sm:w-auto" loading={save.isPending}>
          {t('income.save')}
        </Button>
        <p role="status" className="text-body font-medium text-primary">
          {save.isSuccess && !form.formState.isDirty ? t('income.saved') : ''}
        </p>
      </div>
    </form>
  );
}
