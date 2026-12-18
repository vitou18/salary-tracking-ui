import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Currency } from '@/api/types';
import { Card, ErrorState, Icon, Loading, SkeletonText } from '@/components/ui';
import { useCurrentUser } from '@/features/auth/session';
import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/money';
import { currentMonth, formatMonth, parseMonth, type MonthKey } from '@/lib/month';
import { queryKeys } from '@/lib/queryKeys';
import { getIncomeForMonth, listMonthlyIncomes } from './api';
import { MonthIncomeModal, type MonthEdit } from './MonthIncomeModal';

interface Row {
  month: MonthKey;
  amount: string | null;
  custom: boolean;
  note: string | null;
}

/**
 * "Income by month": this month as reports see it (GET /income/{month}, so the UI never
 * re-implements "override, else default"), then every month with its own income this year
 * and next, in the selected currency only.
 */
export function MonthsCard({ currency }: { currency: Currency }) {
  const { t, i18n } = useTranslation();
  const me = useCurrentUser();
  const thisMonth = currentMonth(me.timezone);
  const year = parseMonth(thisMonth).year;
  const [editing, setEditing] = useState<MonthEdit | null>(null);

  const now = useQuery({
    queryKey: queryKeys.incomeForMonth(thisMonth),
    queryFn: () => getIncomeForMonth(thisMonth),
  });
  const thisYear = useQuery({
    queryKey: queryKeys.monthlyIncomes(year),
    queryFn: () => listMonthlyIncomes(year),
  });
  const nextYear = useQuery({
    queryKey: queryKeys.monthlyIncomes(year + 1),
    queryFn: () => listMonthlyIncomes(year + 1),
  });
  const queries = [now, thisYear, nextYear];

  const rows: Row[] = [];
  if (now.data) {
    const mine = now.data.amounts.find((a) => a.currency === currency);
    rows.push({
      month: thisMonth,
      amount: mine?.amount ?? null,
      custom: mine?.source === 'override',
      note: null,
    });
  }
  for (const m of [...(thisYear.data ?? []), ...(nextYear.data ?? [])]) {
    const mine = m.amounts.find((a) => a.currency === currency);
    if (!mine) continue;
    if (m.month === thisMonth) {
      // Same figure as GET /income gave; only the note lives here.
      const row = rows.find((r) => r.month === thisMonth);
      if (row) row.note = mine.note ?? null;
      continue;
    }
    rows.push({
      month: m.month as MonthKey,
      amount: mine.amount,
      custom: true,
      note: mine.note ?? null,
    });
  }
  rows.sort((a, b) => a.month.localeCompare(b.month));

  return (
    <Card title={t('income.byMonth')} subtitle={t('income.byMonthHint')}>
      {queries.some((q) => q.isPending) ? (
        <Loading>
          <SkeletonText lines={4} />
        </Loading>
      ) : queries.some((q) => q.isError) ? (
        <ErrorState
          error={queries.find((q) => q.isError)?.error}
          onRetry={() => queries.forEach((q) => void q.refetch())}
        />
      ) : (
        <ul className="divide-y divide-border">
          {rows.map((row) => (
            <li key={row.month}>
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    month: row.month,
                    amount: row.custom ? row.amount : null,
                    note: row.note,
                    fixedMonth: true,
                  })
                }
                className="flex w-full items-center justify-between gap-4 rounded-control py-3 text-left hover:bg-subtle/60"
              >
                <span className="min-w-0">
                  <span className="block text-[16px] text-ink">
                    {formatMonth(row.month, i18n.language)}
                    {row.month === thisMonth && (
                      <span className="ml-2 text-label font-normal text-muted">
                        {t('income.thisMonth')}
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-body text-muted">
                    {row.custom
                      ? [t('income.custom'), row.note].filter(Boolean).join(' · ')
                      : row.amount === null
                        ? t('income.notSet')
                        : t('income.usesDefault')}
                  </span>
                </span>
                <span
                  className={cn(
                    'num shrink-0 text-[16px] font-bold',
                    row.amount === null ? 'text-muted' : 'text-ink',
                  )}
                >
                  {row.amount === null ? '—' : formatMoney(row.amount, currency)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() =>
          setEditing({ month: thisMonth, amount: null, note: null, fixedMonth: false })
        }
        className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-control border border-dashed border-primary bg-primary-tint text-[16px] font-semibold text-primary hover:bg-primary/15"
      >
        <Icon name="plus" />
        {t('income.addMonth')}
      </button>

      <MonthIncomeModal currency={currency} edit={editing} onClose={() => setEditing(null)} />
    </Card>
  );
}
