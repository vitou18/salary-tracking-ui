import { http, HttpResponse } from 'msw';
import type {
  CategorySpend,
  Currency,
  Dashboard,
  DashboardCurrency,
  Envelope,
  Expense,
} from '@/api/types';
import { fromMinor, toMinor } from '@/lib/money';
import { currentMonth, parseMonth, type MonthKey } from '@/lib/month';
import { getDb, type MockUser, type StoredExpense } from './db';
import { API, invalid, withUser } from './respond';

/**
 * docs/api/dashboard.md, as a mock: every figure per currency, in whole minor units, rounded
 * down (§2). Alerts stay empty until M9 adds alert settings.
 */

const MONTH_RE = /^(20\d\d|2100)-(0[1-9]|1[0-2])$/;
const CURRENCIES: Currency[] = ['USD', 'KHR'];

/** The user's own date, "2026-12-17". */
function localToday(timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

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

function dashboard(user: MockUser, month: MonthKey): Dashboard {
  const db = getDb();
  const id = user.me.id;
  const today = localToday(user.me.timezone);
  const thisMonth = currentMonth(user.me.timezone);
  const { year, month: m } = parseMonth(month);
  const daysInMonth = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const isCurrentMonth = month === thisMonth;
  const daysRemaining = isCurrentMonth
    ? daysInMonth - Number(today.slice(8)) + 1
    : month < thisMonth
      ? 0
      : daysInMonth;

  const expenses = (db.expenses[id] ?? []).filter((e) => e.localDate.startsWith(`${month}-`));
  const overrides = (db.monthly[id] ?? []).find((x) => x.month === month)?.amounts ?? [];
  const defaults = db.income[id]?.defaults ?? [];
  const incomeOf = (c: Currency) =>
    overrides.find((a) => a.currency === c)?.amount ??
    defaults.find((a) => a.currency === c)?.amount ??
    null;
  const categories = db.categories[id] ?? [];

  // A block appears when there is income in that currency, or spending in it (§4).
  const currencies: DashboardCurrency[] = CURRENCIES.filter(
    (c) => incomeOf(c) !== null || expenses.some((e) => e.currency === c),
  ).map((currency) => {
    const mine = expenses.filter((e) => e.currency === currency);
    const minor = (list: StoredExpense[]) =>
      list.reduce((n, e) => n + toMinor(e.amount, currency), 0);
    const spent = minor(mine);
    const income = incomeOf(currency);
    const incomeMinor = income === null ? null : toMinor(income, currency);
    const remaining = incomeMinor === null ? null : incomeMinor - spent;

    const byCategory: CategorySpend[] = [...new Set(mine.map((e) => e.categoryId))]
      .map((categoryId) => {
        const c = categories.find((x) => x.id === categoryId);
        const amount = minor(mine.filter((e) => e.categoryId === categoryId));
        const budget = c?.budget?.currency === currency ? c.budget.amount : null;
        return {
          categoryId,
          name: c?.name ?? '',
          color: c?.color ?? '#64748b',
          amount: fromMinor(amount, currency),
          count: mine.filter((e) => e.categoryId === categoryId).length,
          budget,
          overBudget: budget !== null && amount > toMinor(budget, currency),
        };
      })
      .sort((a, b) => toMinor(b.amount, currency) - toMinor(a.amount, currency));

    return {
      currency,
      income,
      spent: fromMinor(spent, currency),
      remaining: remaining === null ? null : fromMinor(remaining, currency),
      spentToday: fromMinor(
        isCurrentMonth ? minor(mine.filter((e) => e.localDate === today)) : 0,
        currency,
      ),
      dailyLimit:
        incomeMinor === null ? null : fromMinor(Math.floor(incomeMinor / daysInMonth), currency),
      safePerDay:
        remaining === null || daysRemaining === 0
          ? null
          : fromMinor(Math.max(0, Math.floor(remaining / daysRemaining)), currency),
      expenseCount: mine.length,
      byCategory,
    };
  });

  return {
    month,
    today,
    isCurrentMonth,
    daysInMonth,
    daysRemaining,
    currencies,
    todayItems: isCurrentMonth
      ? expenses
          .filter((e) => e.localDate === today)
          .sort(newestFirst)
          .map((e) => expenseView(id, e))
      : [],
    recent: [...expenses]
      .sort(newestFirst)
      .slice(0, 10)
      .map((e) => expenseView(id, e)),
    alerts: [],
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
