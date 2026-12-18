import { kmMonth } from './khmer';

/**
 * Months travel as `YYYY-MM` strings, the form the API's `?month=` takes. No Date objects in
 * state: a Date carries a time zone, and the user's month is the API's business (it knows the
 * user's timezone).
 */
export type MonthKey = `${number}-${string}`;

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function isMonthKey(value: string): value is MonthKey {
  return MONTH_RE.test(value);
}

export function parseMonth(key: MonthKey): { year: number; month: number } {
  const m = MONTH_RE.exec(key);
  if (!m) throw new Error(`Not a month: ${key}`);
  return { year: Number(m[1]), month: Number(m[2]) };
}

export function toMonthKey(year: number, month: number): MonthKey {
  return `${year}-${String(month).padStart(2, '0')}` as MonthKey;
}

export function addMonths(key: MonthKey, delta: number): MonthKey {
  const { year, month } = parseMonth(key);
  const index = year * 12 + (month - 1) + delta;
  return toMonthKey(Math.floor(index / 12), (index % 12) + 1);
}

/** `-1`, `0` or `1`: string order is month order for `YYYY-MM`. */
export function compareMonths(a: MonthKey, b: MonthKey): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** BCP 47 tag for Intl: Khmer month names come from `km-KH`. */
export function intlLocale(language: string): string {
  return language === 'km' ? 'km-KH' : 'en-GB';
}

/** "December 2026" / "ធ្នូ 2026". Formatted in UTC so no zone can shift the month. */
export function formatMonth(
  key: MonthKey,
  language: string,
  month: 'long' | 'short' = 'long',
): string {
  const { year, month: m } = parseMonth(key);
  if (language === 'km') return `${kmMonth(m)} ${year}`;
  return new Intl.DateTimeFormat(intlLocale(language), {
    month,
    year: 'numeric',
    timeZone: 'UTC',
  }).format(Date.UTC(year, m - 1, 1));
}

/** This month where the user is (their profile timezone), not where the server or browser is. */
export function currentMonth(timeZone: string, now = new Date()): MonthKey {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  return `${year}-${month}` as MonthKey;
}

/** Payday labels: "1st", "22nd" in English, "ថ្ងៃទី 1" in Khmer. */
export function ordinalDay(day: number, language: string): string {
  if (language === 'km') return `ថ្ងៃទី ${day}`;
  const rule = new Intl.PluralRules('en', { type: 'ordinal' }).select(day);
  const suffix = { one: 'st', two: 'nd', few: 'rd' }[rule as 'one' | 'two' | 'few'] ?? 'th';
  return `${day}${suffix}`;
}

/** "Nov" (or "November" with 'long') / Khmer month name, no year: "vs Nov", "31 days in December". */
export function formatMonthName(
  key: MonthKey,
  language: string,
  month: 'long' | 'short' = 'short',
): string {
  const { year, month: m } = parseMonth(key);
  if (language === 'km') return kmMonth(m);
  return new Intl.DateTimeFormat(intlLocale(language), { month, timeZone: 'UTC' }).format(
    Date.UTC(year, m - 1, 1),
  );
}
