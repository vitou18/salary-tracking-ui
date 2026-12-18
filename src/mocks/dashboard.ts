import { http, HttpResponse } from 'msw';
import type {
  CategorySpend,
  Dashboard,
  DashboardAlert,
  DashboardCurrency,
  Envelope,
  Expense,
} from '@/api/types';
import { fromMinor, toMinor } from '@/lib/money';
import { currentMonth, type MonthKey } from '@/lib/month';
import { getDb, type MockUser, type StoredExpense } from './db';
import { API, invalid, withUser } from './respond';
import { CURRENCIES, MONTH_RE, monthSummary } from './summary';

/** docs/api/dashboard.md, as a mock, with the alert rules of alerts.md §2. */

/** A stored expense in the API's shape, its category inlined (expenses.md §3). */
export function expenseView(userId: string, e: StoredExpense): Expense {
  const { categoryId, ...rest } = e;
  const c = (getDb().categories[userId] ?? []).find((x) => x.id === categoryId);
  return {
    ...rest,
    category: {
      id: categoryId,
      name: c?.name ?? '',
      color: c?.color ?? '#64748b',
      archived: c?.archived ?? false,
    },
  };
}

const newestFirst = (a: StoredExpense, b: StoredExpense) => b.spentAt.localeCompare(a.spentAt);

/** Exported so `/alerts/current` reads the very same alerts (alerts.md §5). */
export function dashboard(user: MockUser, month: MonthKey): Dashboard {
  const s = monthSummary(user, month);
  const alerts: DashboardAlert[] = [];

  // A block appears when there is income in that currency, or spending in it (§4).
  const currencies: DashboardCurrency[] = CURRENCIES.filter(
    (c) => s.incomeOf(c) !== null || s.expenses.some((e) => e.currency === c),
  ).map((currency) => {
    const mine = s.expenses.filter((e) => e.currency === currency);
    const spent = s.sum(mine, currency);
    const income = s.incomeOf(currency);
    const incomeMinor = income === null ? null : toMinor(income, currency);
    const remaining = incomeMinor === null ? null : incomeMinor - spent;
    const spentToday = s.isCurrentMonth
      ? s.sum(
          mine.filter((e) => e.localDate === s.today),
          currency,
        )
      : 0;
    const dailyLimit = s.dailyLimitOf(currency);

    const byCategory: CategorySpend[] = [...new Set(mine.map((e) => e.categoryId))]
      .map((categoryId) => {
        const c = s.category(categoryId);
        const items = mine.filter((e) => e.categoryId === categoryId);
        const amount = s.sum(items, currency);
        const budget = s.budgetOf(categoryId, currency);
        return {
          categoryId,
          name: c?.name ?? '',
          color: c?.color ?? '#64748b',
          amount: fromMinor(amount, currency),
          count: items.length,
          budget,
          overBudget: budget !== null && amount > toMinor(budget, currency),
        };
      })
      .sort((a, b) => toMinor(b.amount, currency) - toMinor(a.amount, currency));

    // Alerts: strictly over for the first two, "reached" for the threshold (alerts.md §2).
    if (s.settings.notifyDailyOver && dailyLimit !== null && spentToday > dailyLimit)
      alerts.push({
        code: 'DAILY_OVER',
        currency,
        limit: fromMinor(dailyLimit, currency),
        actual: fromMinor(spentToday, currency),
        categoryId: null,
        categoryName: null,
        thresholdPct: null,
      });
    if (s.settings.notifyCategoryOver)
      for (const b of byCategory.filter((x) => x.overBudget))
        alerts.push({
          code: 'CATEGORY_OVER',
          currency,
          limit: b.budget!,
          actual: b.amount,
          categoryId: b.categoryId,
          categoryName: b.name,
          thresholdPct: null,
        });
    if (incomeMinor !== null && incomeMinor > 0) {
      const share = Math.floor((incomeMinor * s.settings.monthlyThresholdPct) / 100);
      if (spent >= share)
        alerts.push({
          code: 'MONTHLY_THRESHOLD',
          currency,
          limit: fromMinor(share, currency),
          actual: fromMinor(spent, currency),
          categoryId: null,
          categoryName: null,
          thresholdPct: s.settings.monthlyThresholdPct,
        });
    }

    return {
      currency,
      income,
      spent: fromMinor(spent, currency),
      remaining: remaining === null ? null : fromMinor(remaining, currency),
      spentToday: fromMinor(spentToday, currency),
      dailyLimit: dailyLimit === null ? null : fromMinor(dailyLimit, currency),
      safePerDay:
        remaining === null || s.daysRemaining === 0
          ? null
          : fromMinor(Math.max(0, Math.floor(remaining / s.daysRemaining)), currency),
      expenseCount: mine.length,
      byCategory,
    };
  });

  return {
    month,
    today: s.today,
    isCurrentMonth: s.isCurrentMonth,
    daysInMonth: s.daysInMonth,
    daysRemaining: s.daysRemaining,
    currencies,
    todayItems: s.isCurrentMonth
      ? s.expenses
          .filter((e) => e.localDate === s.today)
          .sort(newestFirst)
          .map((e) => expenseView(user.me.id, e))
      : [],
    recent: [...s.expenses]
      .sort(newestFirst)
      .slice(0, 10)
      .map((e) => expenseView(user.me.id, e)),
    alerts,
  };
}

export const dashboardHandlers = [
  http.get(`${API}/dashboard`, ({ request }) =>
    withUser((user) => {
      const month =
        new URL(request.url).searchParams.get('month') ?? currentMonth(user.me.timezone);
      if (!MONTH_RE.test(month))
        return invalid([
          { field: 'month', issue: 'must be a month like 2026-12, between 2000 and 2100' },
        ]);
      return HttpResponse.json<Envelope<Dashboard>>({ data: dashboard(user, month as MonthKey) });
    }),
  ),
];
