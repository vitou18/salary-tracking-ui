import { http, HttpResponse } from 'msw';
import type {
  CategoryChange,
  Currency,
  DaySpend,
  Envelope,
  HistoryMonth,
  MonthlyReport,
  MonthlyReportCurrency,
  ReportHistory,
} from '@/api/types';
import { fromMinor, toMinor } from '@/lib/money';
import { addMonths, currentMonth, type MonthKey } from '@/lib/month';
import { getDb, type MockUser, type StoredExpense } from './db';
import { API, invalid, withUser } from './respond';
import { CURRENCIES, MONTH_RE, monthSummary } from './summary';

/** docs/api/reports.md, as a mock: `/reports/monthly`, `/reports/history` and `/reports/export`. */

function monthly(user: MockUser, month: MonthKey): MonthlyReport {
  const s = monthSummary(user, month);
  const previousMonth = addMonths(month, -1);

  const currencies: MonthlyReportCurrency[] = CURRENCIES.filter(
    (c) =>
      s.incomeOf(c) !== null ||
      s.expenses.some((e) => e.currency === c) ||
      s.previous.some((e) => e.currency === c),
  ).map((currency) => {
    const mine = s.expenses.filter((e) => e.currency === currency);
    const before = s.previous.filter((e) => e.currency === currency);
    const limit = s.dailyLimitOf(currency);

    // Every day of the month, empty ones too (§2).
    const byDay: DaySpend[] = Array.from({ length: s.daysInMonth }, (_, i) => {
      const date = `${month}-${String(i + 1).padStart(2, '0')}`;
      const items = mine.filter((e) => e.localDate === date);
      const amount = s.sum(items, currency);
      return {
        date,
        amount: fromMinor(amount, currency),
        count: items.length,
        overLimit: limit !== null && amount > limit,
      };
    });

    // A category appears when it was spent in either month (§2).
    const ids = [...new Set([...mine, ...before].map((e) => e.categoryId))];
    const byCategory: CategoryChange[] = ids
      .map((categoryId) => {
        const c = s.category(categoryId);
        const items = mine.filter((e) => e.categoryId === categoryId);
        const amount = s.sum(items, currency);
        const prev = s.sum(
          before.filter((e) => e.categoryId === categoryId),
          currency,
        );
        const budget = s.budgetOf(categoryId, currency);
        return {
          categoryId,
          name: c?.name ?? '',
          color: c?.color ?? '#64748b',
          amount: fromMinor(amount, currency),
          count: items.length,
          previousAmount: fromMinor(prev, currency),
          change: fromMinor(amount - prev, currency),
          changePct: prev === 0 ? null : Math.round(((amount - prev) * 100) / prev),
          budget,
          overBudget: budget !== null && amount > toMinor(budget, currency),
        };
      })
      .sort((a, b) => toMinor(b.amount, currency) - toMinor(a.amount, currency));

    return {
      currency,
      income: s.incomeOf(currency),
      spent: fromMinor(s.sum(mine, currency), currency),
      previousSpent: fromMinor(s.sum(before, currency), currency),
      dailyLimit: limit === null ? null : fromMinor(limit, currency),
      expenseCount: mine.length,
      byDay,
      byCategory,
    };
  });

  return { month, previousMonth, daysInMonth: s.daysInMonth, currencies };
}

function history(user: MockUser, endingWith: MonthKey, count: number): ReportHistory {
  const months = Array.from({ length: count }, (_, i) => addMonths(endingWith, i - count + 1));
  const summaries = months.map((m) => monthSummary(user, m));
  return {
    months,
    // A currency is listed when any month in the range has income or spending in it.
    currencies: CURRENCIES.filter((c) =>
      summaries.some((s) => s.incomeOf(c) !== null || s.expenses.some((e) => e.currency === c)),
    ).map((currency) => ({
      currency,
      months: summaries.map((s, i): HistoryMonth => {
        const income = s.incomeOf(currency);
        const spent = s.sum(s.expenses, currency);
        return {
          month: months[i]!,
          income,
          spent: fromMinor(spent, currency),
          remaining:
            income === null ? null : fromMinor(toMinor(income, currency) - spent, currency),
          expenseCount: s.expenses.filter((e) => e.currency === currency).length,
        };
      }),
    })),
  };
}

const EXPORT_PARAMS = new Set(['month', 'categoryId', 'currency', 'q', 'format']);
const EXPORT_LIMIT = 10_000;

/** A value a person wrote that a spreadsheet would run is prefixed with a quote (§5). */
const defuse = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
const cell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

function csv(user: MockUser, rows: StoredExpense[]): string {
  const categories = getDb().categories[user.me.id] ?? [];
  const lines = [
    'date,time,category,name,payment_method,note,amount_usd,amount_khr,recurring',
    ...rows.map((e) =>
      [
        e.localDate,
        e.localTime,
        defuse(categories.find((c) => c.id === e.categoryId)?.name ?? ''),
        defuse(e.name),
        e.paymentMethod,
        defuse(e.note ?? ''),
        e.currency === 'USD' ? e.amount : '',
        e.currency === 'KHR' ? e.amount : '',
        e.recurringId ? 'yes' : 'no',
      ]
        .map(cell)
        .join(','),
    ),
  ];
  // A byte-order mark so Excel reads Khmer as UTF-8; every row ends CRLF (§5).
  return `\uFEFF${lines.map((l) => `${l}\r\n`).join('')}`;
}

export const reportHandlers = [
  http.get(`${API}/reports/monthly`, ({ request }) =>
    withUser((user) => {
      const month =
        new URL(request.url).searchParams.get('month') ?? currentMonth(user.me.timezone);
      if (!MONTH_RE.test(month))
        return invalid([
          { field: 'month', issue: 'must be a month like 2026-12, between 2000 and 2100' },
        ]);
      return HttpResponse.json<Envelope<MonthlyReport>>({ data: monthly(user, month as MonthKey) });
    }),
  ),

  http.get(`${API}/reports/history`, ({ request }) =>
    withUser((user) => {
      const q = new URL(request.url).searchParams;
      const endingWith = q.get('endingWith') ?? currentMonth(user.me.timezone);
      const months = Number(q.get('months') ?? 6);
      if (!MONTH_RE.test(endingWith))
        return invalid([{ field: 'endingWith', issue: 'must be a month like 2026-12' }]);
      if (!Number.isInteger(months) || months < 1 || months > 24)
        return invalid([{ field: 'months', issue: 'must be between 1 and 24' }]);
      return HttpResponse.json<Envelope<ReportHistory>>({
        data: history(user, endingWith as MonthKey, months),
      });
    }),
  ),

  http.get(`${API}/reports/export`, ({ request }) =>
    withUser((user) => {
      const q = new URL(request.url).searchParams;
      const unknown = [...q.keys()].filter((k) => !EXPORT_PARAMS.has(k));
      if (unknown.length)
        return invalid(unknown.map((field) => ({ field, issue: 'is not a known filter' })));
      const format = q.get('format');
      if (format !== null && format !== 'csv')
        return invalid([{ field: 'format', issue: 'must be csv' }]);
      const month = q.get('month');
      if (month !== null && !MONTH_RE.test(month))
        return invalid([{ field: 'month', issue: 'must be a month like 2026-12' }]);
      const categoryId = q.get('categoryId');
      const currency = q.get('currency') as Currency | null;
      const text = q.get('q')?.toLowerCase();
      const rows = (getDb().expenses[user.me.id] ?? [])
        .filter(
          (e) =>
            (!month || e.localDate.startsWith(`${month}-`)) &&
            (!categoryId || e.categoryId === categoryId) &&
            (!currency || e.currency === currency) &&
            (!text || e.name.toLowerCase().includes(text)),
        )
        // Oldest first: a statement reads forwards (§5).
        .sort((a, b) => a.spentAt.localeCompare(b.spentAt) || a.id.localeCompare(b.id));
      if (rows.length > EXPORT_LIMIT)
        return invalid([
          {
            field: 'month',
            issue: `would export ${rows.length} rows; an export holds at most ${EXPORT_LIMIT}. Add a month, a category or a search and export it in parts.`,
          },
        ]);
      return new HttpResponse(csv(user, rows), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="salary-tracking-${month ?? 'all'}.csv"`,
          'Cache-Control': 'no-store',
          'Access-Control-Expose-Headers': 'Content-Disposition',
        },
      });
    }),
  ),
];
