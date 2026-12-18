import { http, HttpResponse } from 'msw';
import type {
  CategoryChange,
  DaySpend,
  Envelope,
  MonthlyReport,
  MonthlyReportCurrency,
} from '@/api/types';
import { fromMinor, toMinor } from '@/lib/money';
import { addMonths, currentMonth, type MonthKey } from '@/lib/month';
import type { MockUser } from './db';
import { API, invalid, withUser } from './respond';
import { CURRENCIES, MONTH_RE, monthSummary } from './summary';

/** docs/api/reports.md §2, as a mock: `/reports/monthly`. History and export come in M8. */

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
];
