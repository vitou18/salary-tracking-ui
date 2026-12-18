import { useMutation, useQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import type { Currency, ExpenseFilters, MonthlyReportCurrency } from '@/api/types';
import {
  AlertBanner,
  Button,
  Card,
  ErrorState,
  Loading,
  MonthSwitcher,
  Skeleton,
  StatCard,
} from '@/components/ui';
import { useCurrentUser } from '@/features/auth/session';
import { DailyChart } from '@/features/dashboard/DailyChart';
import { useCurrency } from '@/hooks/useCurrency';
import { cn } from '@/lib/cn';
import { localDate } from '@/lib/date';
import { formatMoney, fromMinor, toMinor } from '@/lib/money';
import { currentMonth, formatMonth, isMonthKey, type MonthKey } from '@/lib/month';
import { queryKeys } from '@/lib/queryKeys';
import { exportCsv, getMonthlyReport } from './api';
import { ByCategory } from './ByCategory';
import { PastMonths } from './PastMonths';
import { ReportSpending } from './ReportSpending';

/**
 * The Monthly report (design: "Monthly report"). Every figure is the selected currency's block
 * of `GET /reports/monthly`; the list below it is `GET /expenses` with the same month and
 * currency, and Export downloads exactly the rows the list is showing (reports.md §5).
 * Month, category, search and page live in the address, so a report can be bookmarked.
 */
export function ReportsPage() {
  const { t, i18n } = useTranslation();
  const me = useCurrentUser();
  const currency = useCurrency();
  const [params, setParams] = useSearchParams();
  const listRef = useRef<HTMLDivElement>(null);

  const thisMonth = currentMonth(me.timezone);
  const asked = params.get('month');
  const month: MonthKey = asked && isMonthKey(asked) && asked <= thisMonth ? asked : thisMonth;
  const monthArg = month === thisMonth ? null : month;
  const categoryId = params.get('category') ?? undefined;
  const q = params.get('q') ?? '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const filters: ExpenseFilters = { month, currency, categoryId, q: q.trim() || undefined };

  const report = useQuery({
    queryKey: queryKeys.monthlyReport(monthArg),
    queryFn: () => getMonthlyReport(monthArg ?? undefined),
  });

  /** Changes some search params; anything but the page starts the list again at page 1. */
  const update = (changes: Record<string, string | null>) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        for (const [k, v] of Object.entries(changes)) {
          if (v === null || v === '') next.delete(k);
          else next.set(k, v);
        }
        if (!('page' in changes)) next.delete('page');
        return next;
      },
      { replace: true },
    );

  const setMonth = (m: MonthKey) => update({ month: m === thisMonth ? null : m });
  const showCategory = (id: string) => {
    update({ category: id });
    listRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  const download = useMutation({
    mutationFn: () => exportCsv(filters),
    onSuccess: ({ blob, filename }) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    },
  });

  const block = report.data?.currencies.find((c) => c.currency === currency);

  return (
    <div className="space-y-section">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-h1 text-ink">{t('reports.title')}</h1>
        <Button
          variant="secondary"
          icon="download"
          loading={download.isPending}
          onClick={() => download.mutate()}
        >
          {t('reports.export')}
        </Button>
      </div>
      {download.isError && (
        <AlertBanner tone="warning" role="alert" title={t('reports.exportFailed')}>
          {download.error.message}
        </AlertBanner>
      )}

      <MonthSwitcher block value={month} onChange={setMonth} max={thisMonth} />

      {report.isPending ? (
        <Loading className="space-y-section">
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-20 rounded-card" />
            <Skeleton className="h-20 rounded-card" />
            <Skeleton className="h-20 rounded-card" />
          </div>
          <Skeleton className="h-64 rounded-card" />
        </Loading>
      ) : report.isError ? (
        <Card>
          <ErrorState error={report.error} onRetry={() => void report.refetch()} />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-section lg:grid-cols-2 lg:items-start">
          <div className="space-y-section">
            <Stats block={block} currency={currency} />
            <Daily
              block={block}
              currency={currency}
              month={month}
              elapsed={
                month === thisMonth
                  ? Number(localDate(me.timezone).slice(8))
                  : report.data.daysInMonth
              }
            />
            <ByCategory
              rows={block?.byCategory ?? []}
              currency={currency}
              month={month}
              previousMonth={report.data.previousMonth as MonthKey}
              selected={categoryId}
              onSelect={showCategory}
            />
          </div>
          <div className="space-y-section">
            <div ref={listRef} className="scroll-mt-4">
              <ReportSpending
                filters={filters}
                page={page}
                block={block}
                currency={currency}
                monthName={formatMonth(month, i18n.language)}
                onCategory={(id) => update({ category: id })}
                onSearch={(text) => update({ q: text })}
                onPage={(n) => update({ page: n === 1 ? null : String(n) })}
              />
            </div>
            <PastMonths month={month} currency={currency} onOpen={setMonth} />
          </div>
        </div>
      )}
    </div>
  );
}

/** Income · Spent · Left, the design's three small cards. */
function Stats({
  block,
  currency,
}: {
  block: MonthlyReportCurrency | undefined;
  currency: Currency;
}) {
  const { t } = useTranslation();
  const income = block?.income ?? null;
  const spent = block?.spent ?? fromMinor(0, currency);
  const left =
    income === null
      ? null
      : fromMinor(toMinor(income, currency) - toMinor(spent, currency), currency);
  return (
    <div className="grid grid-cols-3 gap-3">
      <StatCard
        size="sm"
        label={t('reports.income')}
        value={income === null ? '—' : formatMoney(income, currency)}
      />
      <StatCard size="sm" label={t('reports.spent')} value={formatMoney(spent, currency)} />
      <StatCard
        size="sm"
        label={t('reports.left')}
        value={left === null ? '—' : formatMoney(left, currency)}
        valueTone={left !== null && left.startsWith('-') ? 'warning' : 'primary'}
      />
    </div>
  );
}

/** The month's bars, the average so far, and how many days went over the limit. */
function Daily({
  block,
  currency,
  month,
  elapsed,
}: {
  block: MonthlyReportCurrency | undefined;
  currency: Currency;
  month: MonthKey;
  /** Days of the month that have begun: today's date this month, every day for a past one. */
  elapsed: number;
}) {
  const { t, i18n } = useTranslation();
  if (!block) return null;
  const spent = toMinor(block.spent, currency);
  const avg = fromMinor(Math.floor(spent / Math.max(1, elapsed)), currency);
  const over = block.byDay.filter((d) => d.overLimit).length;
  return (
    <Card
      title={t('reports.daily')}
      action={
        <span className="num text-body text-muted">
          {t('reports.avgPerDay', { amount: formatMoney(avg, currency) })}
        </span>
      }
    >
      <div className="mt-4">
        <DailyChart
          days={block.byDay}
          limit={block.dailyLimit}
          currency={currency}
          label={t('dashboard.chartLabel', { month: formatMonth(month, i18n.language) })}
        />
      </div>
      <p
        className={cn(
          'mt-3 rounded-control px-4 py-3 text-body',
          over > 0 ? 'bg-warning-tint text-warning' : 'bg-subtle text-ink',
        )}
      >
        {block.dailyLimit === null
          ? t('reports.noLimit')
          : over > 0
            ? t('reports.overDays', { count: over, days: elapsed })
            : t('reports.withinDays')}
      </p>
    </Card>
  );
}
