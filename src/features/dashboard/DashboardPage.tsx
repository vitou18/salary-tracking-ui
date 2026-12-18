import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import type {
  Currency,
  Dashboard,
  DashboardAlert,
  DashboardCurrency,
  MonthlyReportCurrency,
} from '@/api/types';
import {
  AlertBanner,
  buttonClasses,
  Card,
  EmptyState,
  ErrorState,
  Loading,
  ProgressBar,
  Skeleton,
} from '@/components/ui';
import { useCurrentUser } from '@/features/auth/session';
import { getMonthlyReport } from '@/features/reports/api';
import { SpendingList } from '@/features/spending/SpendingList';
import { useCurrency } from '@/hooks/useCurrency';
import { ADD_SPENDING_SEARCH } from '@/layouts/navItems';
import { cn } from '@/lib/cn';
import { formatMoney, toMinor } from '@/lib/money';
import {
  addMonths,
  compareMonths,
  currentMonth,
  formatMonth,
  intlLocale,
  isMonthKey,
  type MonthKey,
} from '@/lib/month';
import { queryKeys } from '@/lib/queryKeys';
import { getDashboard } from './api';
import { DailyChart } from './DailyChart';

/** Months offered by the picker: this one and the eleven before it. */
const PICKER_MONTHS = 12;

/**
 * The home screen (design: "Dashboard"). Every figure comes from one `GET /dashboard`, in
 * the selected currency's block; the daily chart is the month's `byDay` from the report,
 * which reads the same monthly summary (reports.md §1).
 */
export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const me = useCurrentUser();
  const currency = useCurrency();
  const [params, setParams] = useSearchParams();
  const thisMonth = currentMonth(me.timezone);
  const asked = params.get('month');
  const month: MonthKey = asked && isMonthKey(asked) ? asked : thisMonth;
  const monthArg = month === thisMonth ? null : month;

  const dashboard = useQuery({
    queryKey: queryKeys.dashboard(monthArg),
    queryFn: () => getDashboard(monthArg ?? undefined),
  });
  const report = useQuery({
    queryKey: queryKeys.monthlyReport(monthArg),
    queryFn: () => getMonthlyReport(monthArg ?? undefined),
  });

  const months = Array.from({ length: PICKER_MONTHS }, (_, i) => addMonths(thisMonth, -i));
  if (!months.includes(month)) months.push(month);
  months.sort((a, b) => compareMonths(b, a));

  const setMonth = (m: string) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (m === thisMonth) next.delete('month');
        else next.set('month', m);
        return next;
      },
      { replace: true },
    );

  const todayLabel = dashboard.data
    ? new Intl.DateTimeFormat(intlLocale(i18n.language), {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        timeZone: 'UTC',
      }).format(new Date(`${dashboard.data.today}T00:00:00Z`))
    : '';

  return (
    <div className="space-y-section">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-body text-muted">
            {t('dashboard.greeting', { name: me.fullName, date: todayLabel })}
          </p>
          <h1 className="text-h1 text-ink">{t('app.name')}</h1>
        </div>
        <label className="shrink-0">
          <span className="sr-only">{t('dashboard.month')}</span>
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-11 cursor-pointer rounded-pill border border-border bg-surface pl-4 pr-8 text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-primary/25"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonth(m, i18n.language, 'short')}
              </option>
            ))}
          </select>
        </label>
      </div>

      {dashboard.isPending ? (
        <Loading className="space-y-section">
          <Skeleton className="h-44 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </Loading>
      ) : dashboard.isError ? (
        <Card>
          <ErrorState error={dashboard.error} onRetry={() => void dashboard.refetch()} />
        </Card>
      ) : (
        <Body
          data={dashboard.data}
          currency={currency}
          month={month}
          report={report.data?.currencies.find((c) => c.currency === currency)}
        />
      )}
    </div>
  );
}

function Body({
  data,
  currency,
  month,
  report,
}: {
  data: Dashboard;
  currency: Currency;
  month: MonthKey;
  report: MonthlyReportCurrency | undefined;
}) {
  const { t, i18n } = useTranslation();
  const block = data.currencies.find((c) => c.currency === currency);
  const monthName = formatMonth(month, i18n.language);

  if (!block)
    return (
      <Card>
        <EmptyState
          icon="wallet"
          title={t('dashboard.empty', { currency, month: monthName })}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/settings/income" className={buttonClasses({ variant: 'secondary' })}>
                {t('dashboard.setIncome')}
              </Link>
              <Link to={{ search: ADD_SPENDING_SEARCH }} className={buttonClasses()}>
                {t('dashboard.addSpending')}
              </Link>
            </div>
          }
        >
          {t('dashboard.emptyHint')}
        </EmptyState>
      </Card>
    );

  const alerts = data.alerts.filter((a) => a.currency === currency);
  const today = data.todayItems.filter((e) => e.currency === currency);
  const todayIds = new Set(today.map((e) => e.id));
  const recent = data.recent.filter((e) => e.currency === currency && !todayIds.has(e.id));

  return (
    <>
      {alerts.map((a) => (
        <AlertBanner
          key={`${a.code}-${a.categoryId ?? ''}`}
          tone="warning"
          role="alert"
          {...alertText(a, t)}
        />
      ))}

      <div className="grid grid-cols-1 gap-section lg:grid-cols-2 lg:items-start">
        <div className="space-y-section">
          <Summary block={block} data={data} monthName={monthName} />
          <WhereMoneyGoes block={block} month={month} />
        </div>
        <div className="space-y-section">
          {data.isCurrentMonth && (
            <Card title={t('dashboard.today')}>
              {today.length ? (
                <div className="mt-2">
                  <SpendingList items={today} />
                </div>
              ) : (
                <p className="mt-2 text-body text-muted">{t('dashboard.nothingToday')}</p>
              )}
            </Card>
          )}
          {report && (
            <Card
              title={t('dashboard.daily')}
              subtitle={
                report.dailyLimit
                  ? t('dashboard.dailyHint', { limit: formatMoney(report.dailyLimit, currency) })
                  : t('dashboard.dailyNoLimit')
              }
            >
              <div className="mt-4">
                <DailyChart
                  days={report.byDay}
                  limit={report.dailyLimit}
                  currency={currency}
                  label={t('dashboard.chartLabel', { month: monthName })}
                />
              </div>
            </Card>
          )}
          {(recent.length > 0 || !data.isCurrentMonth) && (
            <Card title={t('dashboard.recent')}>
              {recent.length ? (
                <div className="mt-2">
                  <SpendingList items={recent} showDate />
                </div>
              ) : (
                <p className="mt-2 text-body text-muted">{t('dashboard.noRecent')}</p>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

/** The design's green card: remaining, a bar of the income spent, and three figures. */
function Summary({
  block,
  data,
  monthName,
}: {
  block: DashboardCurrency;
  data: Dashboard;
  monthName: string;
}) {
  const { t } = useTranslation();
  const c = block.currency;
  const income = block.income;
  // null is not zero: no income means no bar and no "remaining" (dashboard.md §8.2).
  const pct =
    income && toMinor(income, c) > 0
      ? Math.round((toMinor(block.spent, c) * 100) / toMinor(income, c))
      : null;
  const remaining = block.remaining;
  const negative = remaining !== null && remaining.startsWith('-');

  return (
    <Card tone="primary">
      <p className="text-body text-on-primary/85">
        {remaining === null
          ? data.isCurrentMonth
            ? t('dashboard.spentThisMonth')
            : t('dashboard.spentIn', { month: monthName })
          : data.isCurrentMonth
            ? t('dashboard.remaining')
            : t('dashboard.remainingIn', { month: monthName })}
      </p>
      <p className={cn('num mt-1 text-display', negative && 'text-warning-tint')}>
        {formatMoney(remaining ?? block.spent, c)}
      </p>
      {pct !== null && (
        <ProgressBar
          className="mt-4"
          tone="inverse"
          value={pct}
          label={t('dashboard.spentOfIncome')}
          hideLabel
        />
      )}
      <dl className="mt-4 flex justify-between gap-3 text-body">
        <div>
          <dt className="text-on-primary/85">{t('dashboard.income')}</dt>
          <dd className="num font-semibold">{income === null ? '—' : formatMoney(income, c)}</dd>
        </div>
        <div>
          <dt className="text-on-primary/85">{t('dashboard.spent')}</dt>
          <dd className="num font-semibold">
            {pct === null
              ? formatMoney(block.spent, c)
              : t('dashboard.spentShare', { amount: formatMoney(block.spent, c), pct })}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-on-primary/85">{t('dashboard.safePerDay')}</dt>
          <dd className="num font-semibold">
            {block.safePerDay === null ? '—' : formatMoney(block.safePerDay, c)}
          </dd>
        </div>
      </dl>
      {income === null && (
        <p className="mt-4 text-body text-on-primary/85">
          {t('dashboard.noIncome', { currency: c, month: monthName })}{' '}
          <Link to="/settings/income" className="font-semibold underline underline-offset-4">
            {t('dashboard.setIncome')}
          </Link>
        </p>
      )}
    </Card>
  );
}

/** One bar per category: its share of this month's spending in this currency. */
function WhereMoneyGoes({ block, month }: { block: DashboardCurrency; month: MonthKey }) {
  const { t } = useTranslation();
  const c = block.currency;
  const total = toMinor(block.spent, c);
  return (
    <Card
      title={t('dashboard.whereMoney')}
      action={
        <Link
          to={`/reports?month=${month}`}
          className="font-semibold text-primary underline-offset-4 hover:underline"
        >
          {t('dashboard.report')}
        </Link>
      }
    >
      {block.byCategory.length === 0 ? (
        <p className="mt-2 text-body text-muted">{t('dashboard.noSpending', { currency: c })}</p>
      ) : (
        <ul className="mt-3 space-y-4">
          {block.byCategory.map((cat) => {
            const share = total > 0 ? Math.round((toMinor(cat.amount, c) * 100) / total) : 0;
            return (
              <li key={cat.categoryId}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2.5 text-[16px] text-ink">
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-sm"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span className="shrink-0 text-[16px]">
                    <span
                      className={cn(
                        'num font-semibold',
                        cat.overBudget ? 'text-warning' : 'text-ink',
                      )}
                    >
                      {formatMoney(cat.amount, c)}
                    </span>{' '}
                    <span className="num text-body text-muted">{share}%</span>
                    {cat.overBudget && (
                      <span className="sr-only">, {t('dashboard.overBudget')}</span>
                    )}
                  </span>
                </div>
                <ProgressBar value={share} label={cat.name} hideLabel color={cat.color} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function alertText(
  a: DashboardAlert,
  t: ReturnType<typeof useTranslation>['t'],
): { title: string; children: string } {
  const money = (v: string) => formatMoney(v, a.currency);
  if (a.code === 'DAILY_OVER') {
    const times = toMinor(a.actual, a.currency) / Math.max(1, toMinor(a.limit, a.currency));
    return {
      title: t('dashboard.alerts.dailyTitle'),
      children: t('dashboard.alerts.dailyBody', {
        actual: money(a.actual),
        limit: money(a.limit),
        times: (Math.floor(times * 10) / 10).toFixed(1),
      }),
    };
  }
  if (a.code === 'CATEGORY_OVER')
    return {
      title: t('dashboard.alerts.categoryTitle', { name: a.categoryName }),
      children: t('dashboard.alerts.categoryBody', {
        actual: money(a.actual),
        limit: money(a.limit),
      }),
    };
  return {
    title: t('dashboard.alerts.thresholdTitle', { pct: a.thresholdPct }),
    children: t('dashboard.alerts.thresholdBody', {
      actual: money(a.actual),
      limit: money(a.limit),
      pct: a.thresholdPct,
    }),
  };
}
