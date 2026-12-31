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
import { ADD_SPENDING_SEARCH } from '@/layouts/navItems';
import { ProfileAvatar } from '@/layouts/ProfileAvatar';
import { cn } from '@/lib/cn';
import { formatMoney, toMinor } from '@/lib/money';
import { formatLongDay } from '@/lib/date';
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
import { MoneyFace } from './MoneyFace';
import { MOODS, moneyMood, type MoneyMood } from './moneyMood';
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
      <header className="flex items-center gap-3">
        {/* The sidebar shows the name on a desktop; on a phone the greeting stands in for it. */}
        <h1 className="sr-only">{t('app.name')}</h1>
        <ProfileAvatar name={me.fullName} avatar={me.avatar} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-h2 text-ink">{t('dashboard.hello', { name: me.fullName })}</p>
          {todayLabel && <p className="truncate text-label font-normal text-muted">{todayLabel}</p>}
        </div>
        <label className="shrink-0">
          <span className="sr-only">{t('dashboard.month')}</span>
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="h-10 cursor-pointer rounded-pill border border-border bg-surface pl-4 pr-8 text-body font-medium text-ink focus:outline-none focus:ring-2 focus:ring-accent/25"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {formatMonth(m, i18n.language, 'short')}
              </option>
            ))}
          </select>
        </label>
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
      <Summary block={block} data={data} monthName={monthName} />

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

/**
 * The month on one card, coloured by mood: what the money face says, what is left (or spent,
 * with no income) and the face itself; then a scale from relaxed to broke, and income, spent with
 * its share of income, and safe per day. One <section>, so its label names everything in it.
 */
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
  // null is not zero: no income means no share and no "remaining" (dashboard.md §8.2).
  const pct =
    income && toMinor(income, c) > 0
      ? Math.round((toMinor(block.spent, c) * 100) / toMinor(income, c))
      : null;
  const remaining = block.remaining;
  const label =
    remaining === null
      ? data.isCurrentMonth
        ? t('dashboard.spentThisMonth')
        : t('dashboard.spentIn', { month: monthName })
      : data.isCurrentMonth
        ? t('dashboard.remaining')
        : t('dashboard.remainingIn', { month: monthName });

  const mood = moneyMood({
    currency: c,
    income,
    remaining,
    spentToday: block.spentToday,
    dailyLimit: block.dailyLimit,
    daysInMonth: data.daysInMonth,
    daysRemaining: data.daysRemaining,
  });
  // Exactly nothing left: the face is "over", but the words must not say "over your income".
  const empty = mood === 'over' && remaining !== null && toMinor(remaining, c) === 0;
  const note =
    remaining === null
      ? null
      : empty
        ? data.isCurrentMonth
          ? t('dashboard.face.note.empty')
          : t('dashboard.face.note.pastEmpty', { month: monthName })
        : !data.isCurrentMonth
          ? mood === 'broke' || mood === 'over'
            ? t('dashboard.face.note.pastOver', { month: monthName })
            : t('dashboard.face.note.pastLeft', { month: monthName })
          : mood === 'nervous'
            ? t('dashboard.face.note.nervous', { count: Math.max(1, data.daysRemaining) })
            : t(`dashboard.face.note.${mood}`);

  return (
    <section
      aria-label={label}
      className={cn('overflow-hidden rounded-card text-hero-ink', HERO_BG[mood])}
    >
      <div className="flex items-center gap-2 px-5 pt-5">
        <div className="min-w-0 flex-1 pb-4">
          {remaining === null ? (
            <p className="text-body text-hero-muted">{label}</p>
          ) : (
            <p className="text-[17px] font-semibold leading-6">
              {t(`dashboard.face.title.${mood}`)}
            </p>
          )}
          <div className="mt-1">
            {remaining !== null && <p className="sr-only">{label}</p>}
            <p className="num truncate text-[34px] font-bold leading-[42px]">
              {formatMoney(remaining ?? block.spent, c)}
            </p>
            {note && <p className="text-label font-normal text-hero-muted">{note}</p>}
          </div>
        </div>
        <MoneyFace
          mood={mood}
          className="-mr-1 h-[112px] w-[112px] shrink-0 self-end lg:h-32 lg:w-32"
        />
      </div>

      <div className="bg-black/25">
        <MoodScale mood={mood} />
        <dl className="grid grid-cols-3 gap-3 px-5 pb-3.5 pt-3 text-label">
          <div className="min-w-0">
            <dt className="font-normal text-hero-muted">{t('dashboard.income')}</dt>
            <dd className="num mt-0.5 truncate font-semibold">
              {income === null ? '—' : formatMoney(income, c)}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="font-normal text-hero-muted">{t('dashboard.spent')}</dt>
            <dd className="num mt-0.5 truncate font-semibold">
              {formatMoney(block.spent, c)}
              {pct !== null && (
                <>
                  <span aria-hidden="true"> · {pct}%</span>
                  <span className="sr-only">, {t('dashboard.ofIncome', { pct })}</span>
                </>
              )}
            </dd>
          </div>
          <div className="min-w-0 text-right">
            <dt className="font-normal text-hero-muted">{t('dashboard.safePerDay')}</dt>
            <dd className="num mt-0.5 truncate font-semibold">
              {block.safePerDay === null ? '—' : formatMoney(block.safePerDay, c)}
            </dd>
          </div>
        </dl>
      </div>

      {income === null && (
        <p className="px-5 pb-4 pt-3 text-body text-hero-muted">
          {t('dashboard.noIncome', { currency: c, month: monthName })}{' '}
          <Link
            to="/settings/income"
            className="font-semibold text-hero-ink underline underline-offset-4"
          >
            {t('dashboard.setIncome')}
          </Link>
        </p>
      )}
    </section>
  );
}

const HERO_BG: Record<MoneyMood, string> = {
  rich: 'bg-hero-rich',
  good: 'bg-hero-good',
  nervous: 'bg-hero-nervous',
  nearly: 'bg-hero-nearly',
  over: 'bg-hero-over',
  broke: 'bg-hero-broke',
};

/** The scale's steps, from relaxed to broke: decorative, the words above already say it. */
const SCALE: Record<MoneyMood, string> = {
  rich: 'bg-[#4FBF7A]',
  good: 'bg-[#5AA9E6]',
  nervous: 'bg-[#E8C440]',
  nearly: 'bg-[#F0A03C]',
  over: 'bg-[#EC6A4C]',
  broke: 'bg-[#E0506A]',
};

/** Six steps from relaxed to broke, with a small face on the one the month is at. */
function MoodScale({ mood }: { mood: MoneyMood }) {
  const { t } = useTranslation();
  return (
    <div aria-hidden="true" className="px-5 pt-4">
      <div className="flex items-center gap-1.5">
        {MOODS.map((m) => (
          <div key={m} className="relative flex h-6 flex-1 items-center justify-center">
            <span
              className={cn('h-1.5 w-full rounded-pill', SCALE[m], m === mood ? '' : 'opacity-35')}
            />
            {m === mood && (
              <span className="absolute grid h-6 w-6 place-items-center rounded-full bg-white/90 ring-2 ring-white">
                <MoneyFace mood={m} bust={false} className="h-5 w-5" />
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[12px] leading-4 text-hero-muted">
        <span>{t('dashboard.face.relaxed')}</span>
        <span>{t('dashboard.face.broke')}</span>
      </div>
    </div>
  );
}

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
