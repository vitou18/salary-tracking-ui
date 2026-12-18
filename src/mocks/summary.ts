import type { AlertSettings, Currency } from '@/api/types';
import { localDate } from '@/lib/date';
import { toMinor } from '@/lib/money';
import { addMonths, currentMonth, parseMonth, type MonthKey } from '@/lib/month';
import { defaultAlertSettings, getDb, type MockUser, type StoredExpense } from './db';

/**
 * The mock's `monthly_summary()`: one month's figures, worked out once, for the dashboard
 * and the reports alike, so the two cannot disagree (reports.md §1). Whole minor units,
 * rounded down (dashboard.md §2).
 */

export const CURRENCIES: Currency[] = ['USD', 'KHR'];
export const MONTH_RE = /^(20\d\d|2100)-(0[1-9]|1[0-2])$/;

export function daysIn(month: MonthKey): number {
  const { year, month: m } = parseMonth(month);
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
}

export function monthSummary(user: MockUser, month: MonthKey) {
  const db = getDb();
  const id = user.me.id;
  const today = localDate(user.me.timezone);
  const thisMonth = currentMonth(user.me.timezone);
  const daysInMonth = daysIn(month);
  const isCurrentMonth = month === thisMonth;
  const daysRemaining = isCurrentMonth
    ? daysInMonth - Number(today.slice(8)) + 1
    : month < thisMonth
      ? 0
      : daysInMonth;
  const settings: AlertSettings = db.alertSettings[id] ?? defaultAlertSettings(user.me.createdAt);

  const inMonth = (m: MonthKey) =>
    (db.expenses[id] ?? []).filter((e) => e.localDate.startsWith(`${m}-`));
  const expenses = inMonth(month);
  const previous = inMonth(addMonths(month, -1));

  const overrides = (db.monthly[id] ?? []).find((x) => x.month === month)?.amounts ?? [];
  const defaults = db.income[id]?.defaults ?? [];
  const incomeOf = (c: Currency) =>
    overrides.find((a) => a.currency === c)?.amount ??
    defaults.find((a) => a.currency === c)?.amount ??
    null;

  const sum = (list: StoredExpense[], c: Currency) =>
    list.filter((e) => e.currency === c).reduce((n, e) => n + toMinor(e.amount, c), 0);

  /** auto: income ÷ days, rounded down; custom: the user's figure, or none (alerts.md §4). */
  const dailyLimitOf = (c: Currency): number | null => {
    if (settings.dailyLimitMode === 'custom') {
      const custom = settings.dailyLimitCustom.find((x) => x.currency === c);
      return custom ? toMinor(custom.amount, c) : null;
    }
    const income = incomeOf(c);
    return income === null ? null : Math.floor(toMinor(income, c) / daysInMonth);
  };

  const category = (categoryId: string) =>
    (db.categories[id] ?? []).find((x) => x.id === categoryId);
  const budgetOf = (categoryId: string, c: Currency) => {
    const b = category(categoryId)?.budget;
    return b?.currency === c ? b.amount : null;
  };

  return {
    today,
    isCurrentMonth,
    daysInMonth,
    daysRemaining,
    settings,
    expenses,
    previous,
    incomeOf,
    sum,
    dailyLimitOf,
    category,
    budgetOf,
  };
}
