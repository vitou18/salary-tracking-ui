import { api } from '@/api/client';
import type { Envelope, MonthlyReport } from '@/api/types';

/** docs/api/reports.md §2: day by day, category by category. No month = the user's own. */
export async function getMonthlyReport(month?: string): Promise<MonthlyReport> {
  const params = month ? { month } : undefined;
  return (await api.get<Envelope<MonthlyReport>>('/reports/monthly', { params })).data.data;
}
