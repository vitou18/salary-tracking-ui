import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import type { Currency } from '@/api/types';
import { Badge, Card, ErrorState, Loading, SkeletonText } from '@/components/ui';
import { useCurrentUser } from '@/features/auth/session';
import { formatMoney } from '@/lib/money';
import { addMonths, currentMonth, formatMonth, type MonthKey } from '@/lib/month';
import { queryKeys } from '@/lib/queryKeys';
import { getReportHistory } from './api';

/** How many months the card looks back (PLAN.md 8.1). */
const PAST_MONTHS = 6;

/**
 * The six months before the one on screen, newest first, from `GET /reports/history`
 * (reports.md §4). A month before the account was opened shows only if something was spent
 * in it: otherwise it is not a month of saving everything. Choosing one opens it.
 */
export function PastMonths({
  month,
  currency,
  onOpen,
}: {
  month: MonthKey;
  currency: Currency;
  onOpen: (month: MonthKey) => void;
}) {
  const { t, i18n } = useTranslation();
  const me = useCurrentUser();
  const endingWith = addMonths(month, -1);
  // The month the account was opened, where the user is. Default income counts for every
  // month (reports.md §4), so before this a month would read as "saved" it all.
  const joined = currentMonth(me.timezone, new Date(me.createdAt));
  const history = useQuery({
    queryKey: queryKeys.reportHistory(endingWith),
    queryFn: () => getReportHistory(endingWith, PAST_MONTHS),
  });

  const rows =
    history.data?.currencies
      .find((c) => c.currency === currency)
      ?.months.filter((m) => m.expenseCount > 0 || (m.income !== null && m.month >= joined))
      .reverse() ?? [];

  return (
    <Card title={t('reports.past')}>
      {history.isPending ? (
        <Loading className="mt-3">
          <SkeletonText lines={3} />
        </Loading>
      ) : history.isError ? (
        <ErrorState error={history.error} onRetry={() => void history.refetch()} />
      ) : rows.length === 0 ? (
        <p className="mt-2 text-body text-muted">{t('reports.noPast')}</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {rows.map((m) => {
            const over = m.remaining?.startsWith('-') ?? false;
            return (
              <li key={m.month}>
                <button
                  type="button"
                  onClick={() => onOpen(m.month as MonthKey)}
                  className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-control px-2 py-3 text-left hover:bg-subtle/60"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[16px] font-semibold text-ink">
                      {formatMonth(m.month as MonthKey, i18n.language)}
                    </span>
                    <span className="num block truncate text-body text-muted">
                      {m.income === null
                        ? t('reports.spentOnly', { spent: formatMoney(m.spent, currency) })
                        : t('reports.spentOf', {
                            spent: formatMoney(m.spent, currency),
                            income: formatMoney(m.income, currency),
                          })}
                    </span>
                  </span>
                  {m.remaining !== null && (
                    <Badge tone={over ? 'over' : 'safe'}>
                      {over
                        ? t('reports.over', { amount: formatMoney(m.remaining.slice(1), currency) })
                        : t('reports.saved', { amount: formatMoney(m.remaining, currency) })}
                    </Badge>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
