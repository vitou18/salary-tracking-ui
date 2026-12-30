import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import type { Currency, Dashboard, DashboardCurrency, MonthlyReportCurrency } from '@/api/types';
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
import { CategoryMark } from '@/features/settings/categories/CategoryMark';
import { useCategoryIcons } from '@/features/settings/categories/useCategoryIcons';

import { getMonthlyReport } from '@/features/reports/api';
import { SpendingList } from '@/features/spending/SpendingList';
import { useCurrency } from '@/hooks/useCurrency';
import { BrandMark } from '@/layouts/BrandMark';
import { ADD_SPENDING_SEARCH } from '@/layouts/navItems';
import { cn } from '@/lib/cn';
import { formatMoney, toMinor } from '@/lib/money';
import { formatLongDay } from '@/lib/date';
import { initials } from '@/lib/initials';
import {
  addMonths,
  compareMonths,
  currentMonth,
  formatMonth,
  isMonthKey,
  type MonthKey,
} from '@/lib/month';
import { queryKeys } from '@/lib/queryKeys';
import { getDashboard } from './api';
import { alertText } from './alertText';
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

  const todayLabel = dashboard.data ? formatLongDay(dashboard.data.today, i18n.language) : '';

  return (
    <div className="space-y-section">
      <header className="space-y-4 lg:space-y-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {/* On a desktop the sidebar already shows the logo and the name, so the heading is
                only there for screen readers. */}
            <BrandMark size="sm" className="lg:hidden" />
            <h1 className="truncate text-h1 text-ink lg:sr-only">{t('app.name')}</h1>
          </div>
          <Link
            to="/settings/profile"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill bg-primary text-body font-semibold text-on-primary lg:hidden"
          >
            <span aria-hidden="true">{initials(me.fullName)}</span>
            <span className="sr-only">{t('pages.settingsProfile')}</span>
          </Link>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-h2 text-ink">
              {t('dashboard.hello', { name: me.fullName })}
            </p>
            {todayLabel && <p className="text-body text-muted">{todayLabel}</p>}
          </div>
          <label className="shrink-0">
            <span className="sr-only">{t('dashboard.month')}</span>
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-11 cursor-pointer rounded-pill border border-border bg-surface pl-4 pr-8 text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-accent/25"
            >
              {months.map((m) => (
                <option key={m} value={m}>
                  {formatMonth(m, i18n.language, 'short')}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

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
      <p className="text-body text-muted">
        {remaining === null
          ? data.isCurrentMonth
            ? t('dashboard.spentThisMonth')
            : t('dashboard.spentIn', { month: monthName })
          : data.isCurrentMonth
            ? t('dashboard.remaining')
            : t('dashboard.remainingIn', { month: monthName })}
      </p>
      <p className={cn('num mt-1 text-display', negative ? 'text-warning' : 'text-accent')}>
        {formatMoney(remaining ?? block.spent, c)}
      </p>
      {pct !== null && (
        <ProgressBar className="mt-4" value={pct} label={t('dashboard.spentOfIncome')} hideLabel />
      )}
      <dl className="mt-4 flex justify-between gap-3 text-body">
        <div>
          <dt className="text-muted">{t('dashboard.income')}</dt>
          <dd className="num font-semibold">{income === null ? '—' : formatMoney(income, c)}</dd>
        </div>
        <div>
          <dt className="text-muted">{t('dashboard.spent')}</dt>
          <dd className="num font-semibold">
            {pct === null
              ? formatMoney(block.spent, c)
              : t('dashboard.spentShare', { amount: formatMoney(block.spent, c), pct })}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-muted">{t('dashboard.safePerDay')}</dt>
          <dd className="num font-semibold">
            {block.safePerDay === null ? '—' : formatMoney(block.safePerDay, c)}
          </dd>
        </div>
      </dl>
      {income === null && (
        <p className="mt-4 text-body text-muted">
          {t('dashboard.noIncome', { currency: c, month: monthName })}{' '}
          <Link
            to="/settings/income"
            className="font-semibold text-accent underline underline-offset-4"
          >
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
  const icons = useCategoryIcons();
  const c = block.currency;
  const total = toMinor(block.spent, c);
  return (
    <Card
      title={t('dashboard.whereMoney')}
      action={
        <Link
          to={`/reports?month=${month}`}
          className="font-semibold text-accent underline-offset-4 hover:underline"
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
                    <CategoryMark icon={icons.get(cat.categoryId)} color={cat.color} size="md" />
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
