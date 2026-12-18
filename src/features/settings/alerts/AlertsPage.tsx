import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ApiError } from '@/api/errors';
import {
  THRESHOLD_PCTS,
  type AlertSettings,
  type Currency,
  type Dashboard,
  type DashboardAlert,
} from '@/api/types';
import {
  AlertBanner,
  Button,
  Card,
  Chip,
  ErrorState,
  Input,
  Loading,
  Segmented,
  Skeleton,
  Toggle,
} from '@/components/ui';
import { getDashboard } from '@/features/dashboard/api';
import { alertText } from '@/features/dashboard/alertText';
import { useCurrency } from '@/hooks/useCurrency';
import { formErrorMessage } from '@/lib/formErrors';
import { CURRENCY_SIGN, formatMoney, fromMinor, parseAmountInput, toMinor } from '@/lib/money';
import { formatMonth, formatMonthName, type MonthKey } from '@/lib/month';
import { queryKeys } from '@/lib/queryKeys';
import { getAlertSettings, putAlertSettings } from './api';

type Pct = (typeof THRESHOLD_PCTS)[number];

/**
 * Settings › Spending alerts (design: "Settings › Spending alerts"). The daily limit and the
 * threshold are shown in the selected currency only; a custom limit in the other currency is
 * kept as it is when saving (PUT replaces the whole setting, alerts.md §4).
 */
export function AlertsPage() {
  const { t } = useTranslation();
  const settings = useQuery({ queryKey: queryKeys.alertSettings, queryFn: getAlertSettings });
  // Kept here: the form starts again (keyed on updatedAt) after each save.
  const [savedAt, setSavedAt] = useState<string | null>(null);
  // This month's figures: the automatic limit, "Notify at $280 of $350", and the preview.
  const dashboard = useQuery({
    queryKey: queryKeys.dashboard(null),
    queryFn: () => getDashboard(),
  });

  return (
    <div className="max-w-2xl">
      <p className="text-[15px] text-muted">{t('alerts.subtitle')}</p>
      <div className="mt-5">
        {settings.isPending || dashboard.isPending ? (
          <Loading className="space-y-section">
            <Skeleton className="h-40 rounded-card" />
            <Skeleton className="h-64 rounded-card" />
          </Loading>
        ) : settings.isError || dashboard.isError ? (
          <Card>
            <ErrorState
              error={settings.error ?? dashboard.error}
              onRetry={() => {
                void settings.refetch();
                void dashboard.refetch();
              }}
            />
          </Card>
        ) : (
          <AlertsForm
            key={settings.data.updatedAt}
            settings={settings.data}
            dashboard={dashboard.data}
            justSaved={savedAt === settings.data.updatedAt}
            onSaved={setSavedAt}
          />
        )}
      </div>
    </div>
  );
}

function AlertsForm({
  settings,
  dashboard,
  justSaved,
  onSaved,
}: {
  settings: AlertSettings;
  dashboard: Dashboard;
  justSaved: boolean;
  onSaved: (updatedAt: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const currency = useCurrency();
  const queryClient = useQueryClient();

  const stored = settings.dailyLimitCustom.find((m) => m.currency === currency);
  const [mode, setMode] = useState(settings.dailyLimitMode);
  const [amount, setAmount] = useState(stored?.amount ?? '');
  const [notifyDaily, setNotifyDaily] = useState(settings.notifyDailyOver);
  const [notifyCategory, setNotifyCategory] = useState(settings.notifyCategoryOver);
  const [pct, setPct] = useState<Pct>(settings.monthlyThresholdPct);
  const [amountError, setAmountError] = useState('');

  const block = dashboard.currencies.find((c) => c.currency === currency);
  const income = block?.income ?? null;
  const incomeMinor = income === null ? null : toMinor(income, currency);
  // The API's automatic limit: income ÷ days in the month, rounded down (alerts.md §4).
  const autoLimit = incomeMinor === null ? null : Math.floor(incomeMinor / dashboard.daysInMonth);
  // The amount counts only in custom mode; in auto the stored figure is kept as it is.
  const parsed =
    mode === 'custom'
      ? amount.trim()
        ? parseAmountInput(amount, currency)
        : null
      : (stored?.amount ?? null);
  const others = settings.dailyLimitCustom.filter((m) => m.currency !== currency);
  const dirty =
    mode !== settings.dailyLimitMode ||
    (parsed ?? '') !== (stored?.amount ?? '') ||
    notifyDaily !== settings.notifyDailyOver ||
    notifyCategory !== settings.notifyCategoryOver ||
    pct !== settings.monthlyThresholdPct;

  const save = useMutation({
    mutationFn: () =>
      putAlertSettings({
        dailyLimitMode: mode,
        dailyLimitCustom: [...others, ...(parsed === null ? [] : [{ currency, amount: parsed }])],
        notifyDailyOver: notifyDaily,
        notifyCategoryOver: notifyCategory,
        monthlyThresholdPct: pct,
      }),
    onSuccess: (saved) => {
      // The form is keyed on updatedAt, so it starts again from what was stored.
      queryClient.setQueryData(queryKeys.alertSettings, saved);
      void queryClient.invalidateQueries({ queryKey: queryKeys.allDashboards });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allReports });
      onSaved(saved.updatedAt);
    },
    onError: (error) => {
      // The API names the entry: dailyLimitCustom.<i>.amount. Ours is the last one sent.
      const mine = `dailyLimitCustom.${others.length}.amount`;
      const issue = error instanceof ApiError && error.details.find((d) => d.field === mine);
      if (issue) setAmountError(issue.issue);
    },
  });
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setAmountError('');
    if (mode === 'custom' && amount.trim() && parsed === null) {
      setAmountError(
        t(currency === 'USD' ? 'auth.errors.amountInvalidUSD' : 'auth.errors.amountInvalidKHR'),
      );
      return;
    }
    if (mode === 'custom' && parsed !== null && toMinor(parsed, currency) === 0) {
      setAmountError(t('alerts.limitZero'));
      return;
    }
    // Custom with no figure in any currency would mean "no limit at all" (alerts.md §4).
    if (mode === 'custom' && parsed === null && others.length === 0) {
      setAmountError(t('alerts.limitRequired'));
      return;
    }
    save.mutate();
  };

  const limit = mode === 'auto' ? autoLimit : parsed !== null ? toMinor(parsed, currency) : null;
  const preview = previewAlerts({
    dashboard,
    currency,
    limit,
    notifyDaily,
    notifyCategory,
    pct,
  });
  const monthName = formatMonth(dashboard.month as MonthKey, i18n.language);
  const money = (minor: number) => formatMoney(fromMinor(minor, currency), currency);

  return (
    <form noValidate className="space-y-section" onSubmit={submit}>
      <Card title={t('alerts.dailyLimit')}>
        <Segmented
          className="mt-4 flex w-full"
          label={t('alerts.dailyLimit')}
          value={mode}
          onChange={setMode}
          options={[
            { value: 'auto', label: t('alerts.auto') },
            { value: 'custom', label: t('alerts.custom') },
          ]}
        />
        {mode === 'auto' ? (
          <div className="mt-4 rounded-control bg-primary-tint px-5 py-4 text-primary">
            {autoLimit === null ? (
              <p className="text-body">
                {t('alerts.noIncome', { currency, month: monthName })}{' '}
                <Link to="/settings/income" className="font-semibold underline underline-offset-4">
                  {t('dashboard.setIncome')}
                </Link>
              </p>
            ) : (
              <>
                <p className="num text-body">
                  {t('alerts.autoFormula', {
                    income: formatMoney(income!, currency),
                    days: dashboard.daysInMonth,
                    month: formatMonthName(dashboard.month as MonthKey, i18n.language, 'long'),
                  })}
                </p>
                <p className="mt-1">
                  <span className="num text-[30px] font-bold leading-9">{money(autoLimit)}</span>{' '}
                  <span className="text-body">{t('alerts.perDay')}</span>
                </p>
              </>
            )}
          </div>
        ) : (
          <Input
            className="mt-4"
            label={t('alerts.customLabel')}
            prefix={CURRENCY_SIGN[currency]}
            suffix={<span className="pr-4 text-body text-muted">{currency}</span>}
            inputMode={currency === 'USD' ? 'decimal' : 'numeric'}
            placeholder={currency === 'USD' ? '0.00' : '0'}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setAmountError('');
            }}
            hint={
              autoLimit === null
                ? t('alerts.customHintNoAuto', { currency })
                : t('alerts.customHint', { auto: money(autoLimit), currency })
            }
            error={amountError || undefined}
          />
        )}
      </Card>

      <Card title={t('alerts.notifyWhen')}>
        <div className="mt-3 space-y-4">
          <Toggle
            label={t('alerts.dailyOver')}
            description={t('alerts.dailyOverHint')}
            checked={notifyDaily}
            onChange={setNotifyDaily}
          />
          <Toggle
            label={t('alerts.categoryOver')}
            description={t('alerts.categoryOverHint')}
            checked={notifyCategory}
            onChange={setNotifyCategory}
          />
        </div>
        <div className="mt-5 border-t border-border pt-5">
          <p id="threshold-label" className="text-[16px] text-ink">
            {t('alerts.threshold')}
          </p>
          <p className="num text-body text-muted">
            {incomeMinor === null || incomeMinor === 0
              ? t('alerts.thresholdNoIncome', { currency, month: monthName })
              : t('alerts.thresholdAt', {
                  at: money(Math.floor((incomeMinor * pct) / 100)),
                  income: formatMoney(income!, currency),
                })}
          </p>
          <div role="group" aria-labelledby="threshold-label" className="mt-3 flex flex-wrap gap-3">
            {THRESHOLD_PCTS.map((p) => (
              <Chip
                key={p}
                label={`${p}%`}
                selected={pct === p}
                onClick={() => setPct(p)}
                className="h-11 min-w-16 justify-center"
              />
            ))}
          </div>
        </div>
      </Card>

      <section aria-labelledby="preview-label">
        <h2 id="preview-label" className="px-1 text-label uppercase tracking-wide text-muted">
          {t('alerts.preview')}
        </h2>
        <p className="mb-3 px-1 text-label font-normal text-muted">{t('alerts.previewHint')}</p>
        {preview.length ? (
          <div className="space-y-3">
            {preview.map((a) => (
              <AlertBanner
                key={`${a.code}-${a.categoryId ?? ''}`}
                tone="warning"
                {...alertText(a, t)}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-card border border-border bg-surface px-5 py-4 text-body text-muted">
            {t('alerts.previewNone')}
          </p>
        )}
      </section>

      {save.isError && !amountError && (
        <AlertBanner tone="danger" role="alert" title={formErrorMessage(save.error, t)} />
      )}

      <div className="flex items-center gap-4">
        <Button type="submit" size="lg" className="w-full sm:w-auto" loading={save.isPending}>
          {t('alerts.save')}
        </Button>
        <p role="status" className="text-body font-medium text-primary">
          {justSaved && !dirty ? t('alerts.saved') : ''}
        </p>
      </div>
    </form>
  );
}

/**
 * The banners the dashboard would show right now if these settings were saved: the API's
 * rules (alerts.md §2) over this month's dashboard figures, in the selected currency. Only a
 * preview: the dashboard itself shows the alerts the API sends.
 */
function previewAlerts({
  dashboard,
  currency,
  limit,
  notifyDaily,
  notifyCategory,
  pct,
}: {
  dashboard: Dashboard;
  currency: Currency;
  limit: number | null;
  notifyDaily: boolean;
  notifyCategory: boolean;
  pct: Pct;
}): DashboardAlert[] {
  const block = dashboard.currencies.find((c) => c.currency === currency);
  if (!block) return [];
  const base = { currency, categoryId: null, categoryName: null, thresholdPct: null };
  const out: DashboardAlert[] = [];
  const today = toMinor(block.spentToday, currency);
  if (notifyDaily && dashboard.isCurrentMonth && limit !== null && today > limit)
    out.push({
      ...base,
      code: 'DAILY_OVER',
      limit: fromMinor(limit, currency),
      actual: block.spentToday,
    });
  if (notifyCategory)
    for (const c of block.byCategory.filter((x) => x.overBudget))
      out.push({
        ...base,
        code: 'CATEGORY_OVER',
        limit: c.budget!,
        actual: c.amount,
        categoryId: c.categoryId,
        categoryName: c.name,
      });
  const income = block.income === null ? 0 : toMinor(block.income, currency);
  const share = Math.floor((income * pct) / 100);
  if (income > 0 && toMinor(block.spent, currency) >= share)
    out.push({
      ...base,
      code: 'MONTHLY_THRESHOLD',
      limit: fromMinor(share, currency),
      actual: block.spent,
      thresholdPct: pct,
    });
  return out;
}
