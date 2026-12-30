import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Currency, Expense, ExpenseFilters, MonthlyReportCurrency } from '@/api/types';
import {
  Button,
  Card,
  Chip,
  ErrorState,
  Input,
  Loading,
  Pagination,
  SkeletonText,
} from '@/components/ui';
import { listCategories } from '@/features/settings/categories/api';
import { SpendingList } from '@/features/spending/SpendingList';
import { formatDayHeading } from '@/lib/date';
import { formatMoney, fromMinor, toMinor } from '@/lib/money';
import { queryKeys } from '@/lib/queryKeys';
import { CategoryMark } from '@/features/settings/categories/CategoryMark';
import { useCategoryIcons } from '@/features/settings/categories/useCategoryIcons';
import { listExpenses } from './api';

const PAGE_SIZE = 20;
/** How long typing may pause before the search runs. */
const SEARCH_DELAY_MS = 300;

/**
 * The month's spending in the selected currency: search by name, one category at a time,
 * newest first, grouped by day, 20 to a page (`GET /expenses`, expenses.md §3).
 *
 * The figures beside the list come from the report, not from adding up a page, so they are
 * the whole month's: the count is `meta.total`, the amount is the report's spent (all) or the
 * category's amount (one category). A search has no total in the API, so it shows the count.
 */
export function ReportSpending({
  filters,
  page,
  block,
  currency,
  monthName,
  onCategory,
  onSearch,
  onPage,
}: {
  filters: ExpenseFilters;
  page: number;
  block: MonthlyReportCurrency | undefined;
  currency: Currency;
  monthName: string;
  onCategory: (categoryId: string | null) => void;
  onSearch: (text: string) => void;
  onPage: (page: number) => void;
}) {
  const { t, i18n } = useTranslation();
  const icons = useCategoryIcons();
  const [text, setText] = useState(filters.q ?? '');

  const pushed = useRef(filters.q ?? '');

  // Follow the address when it changes from elsewhere (Clear filters, Back), but not when it
  // is the search this box just sent: the user may have typed on since.
  useEffect(() => {
    const q = filters.q ?? '';
    if (q !== pushed.current) {
      pushed.current = q;
      setText(q);
    }
  }, [filters.q]);
  useEffect(() => {
    const next = text.trim();
    if (next === pushed.current) return;
    const timer = setTimeout(() => {
      pushed.current = next;
      onSearch(next);
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // onSearch is a new function each render; the text is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const list = useQuery({
    queryKey: queryKeys.expenseList(filters, page),
    queryFn: () => listExpenses(filters, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });
  const categories = useQuery({
    queryKey: queryKeys.categories(false),
    queryFn: () => listCategories(false),
  });

  // Active categories, plus archived ones that still have spending this month (they keep
  // their name in the report, categories.md §5).
  const chips = [
    ...(categories.data ?? []).map((c) => ({ id: c.id, name: c.name, color: c.color })),
    ...(block?.byCategory ?? [])
      .filter((r) => toMinor(r.amount, currency) > 0)
      .filter((r) => !(categories.data ?? []).some((c) => c.id === r.categoryId))
      .map((r) => ({ id: r.categoryId, name: r.name, color: r.color })),
  ];

  const filtered = Boolean(filters.categoryId || filters.q);
  const amount = filters.q
    ? null
    : filters.categoryId
      ? (block?.byCategory.find((r) => r.categoryId === filters.categoryId)?.amount ??
        fromMinor(0, currency))
      : (block?.spent ?? fromMinor(0, currency));

  const total = list.data?.meta.total ?? 0;
  const pageCount = Math.ceil(total / PAGE_SIZE);

  return (
    <Card
      title={t('reports.list')}
      action={
        list.data && (
          <span className="num">
            {amount === null
              ? t('reports.items', { count: total })
              : t('reports.itemsTotal', {
                  items: t('reports.items', { count: total }),
                  amount: formatMoney(amount, currency),
                })}
          </span>
        )
      }
    >
      <div className="mt-4 space-y-3">
        <Input
          type="search"
          icon="search"
          label={t('reports.search')}
          hideLabel
          placeholder={t('reports.searchPlaceholder')}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div role="group" aria-label={t('reports.filterLabel')} className="flex flex-wrap gap-2">
          <Chip
            label={t('reports.all')}
            selected={!filters.categoryId}
            onClick={() => onCategory(null)}
          />
          {chips.map((c) => (
            <Chip
              key={c.id}
              label={c.name}
              color={c.color}
              mark={<CategoryMark icon={icons.get(c.id)} color={c.color} />}
              selected={filters.categoryId === c.id}
              onClick={() => onCategory(filters.categoryId === c.id ? null : c.id)}
            />
          ))}
        </div>
      </div>

      {list.isPending ? (
        <Loading className="mt-4">
          <SkeletonText lines={5} />
        </Loading>
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : list.data.data.length === 0 ? (
        <div className="mt-6 text-center">
          <p className="text-body text-muted">
            {filtered ? t('reports.noMatch') : t('reports.empty', { month: monthName })}
          </p>
          {filtered && (
            <Button
              variant="text"
              className="mt-2"
              onClick={() => {
                pushed.current = '';
                setText('');
                onCategory(null);
                onSearch('');
              }}
            >
              {t('reports.clearFilters')}
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-4 space-y-4">
            {groupByDay(list.data.data).map(([date, items]) => {
              // A day's total is the report's when the list is the whole month; under a
              // filter it is what the filter shows of that day.
              const dayTotal = filtered
                ? fromMinor(
                    items.reduce((n, e) => n + toMinor(e.amount, currency), 0),
                    currency,
                  )
                : (block?.byDay.find((d) => d.date === date)?.amount ?? '0');
              return (
                <section key={date} aria-label={formatDayHeading(date, i18n.language)}>
                  <h3 className="flex items-baseline justify-between text-label font-normal text-muted">
                    <span>{formatDayHeading(date, i18n.language)}</span>
                    <span className="num">{formatMoney(dayTotal, currency)}</span>
                  </h3>
                  <SpendingList items={items} />
                </section>
              );
            })}
          </div>
          <Pagination
            className="mt-4 justify-center"
            page={page}
            pageCount={pageCount}
            onChange={onPage}
          />
        </>
      )}
    </Card>
  );
}

/** Newest first in, newest first out: one entry per day, in the order the API gave. */
function groupByDay(items: Expense[]): [string, Expense[]][] {
  const days = new Map<string, Expense[]>();
  for (const e of items) days.set(e.localDate, [...(days.get(e.localDate) ?? []), e]);
  return [...days];
}
