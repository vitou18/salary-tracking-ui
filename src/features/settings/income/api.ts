import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type {
  Envelope,
  IncomeForMonth,
  IncomeSettings,
  IncomeSettingsBody,
  MonthAmount,
  MonthlyIncome,
  Paged,
} from '@/api/types';

/** docs/api/income.md §2. */

export async function getIncomeSettings(): Promise<IncomeSettings> {
  return (await api.get<Envelope<IncomeSettings>>('/income-settings')).data.data;
}

/** PUT replaces the whole setting: send every currency still earned. */
export async function putIncomeSettings(body: IncomeSettingsBody): Promise<IncomeSettings> {
  return (await api.put<Envelope<IncomeSettings>>('/income-settings', body)).data.data;
}

export async function listMonthlyIncomes(year: number): Promise<MonthlyIncome[]> {
  return (await api.get<Paged<MonthlyIncome>>('/monthly-incomes', { params: { year } })).data.data;
}

/** One month's overrides, or null: a 404 is the normal "uses the default" answer. */
export async function getMonthlyIncome(month: string): Promise<MonthlyIncome | null> {
  try {
    return (await api.get<Envelope<MonthlyIncome>>(`/monthly-incomes/${month}`)).data.data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

/** PUT replaces the month: a currency left out loses its override. */
export async function putMonthlyIncome(
  month: string,
  amounts: MonthAmount[],
): Promise<MonthlyIncome> {
  return (await api.put<Envelope<MonthlyIncome>>(`/monthly-incomes/${month}`, { amounts })).data
    .data;
}

/** Removes every currency's override for the month. */
export async function deleteMonthlyIncome(month: string): Promise<void> {
  await api.delete(`/monthly-incomes/${month}`);
}

/** The month's income as reports see it. Never 404s. */
export async function getIncomeForMonth(month: string): Promise<IncomeForMonth> {
  return (await api.get<Envelope<IncomeForMonth>>(`/income/${month}`)).data.data;
}
