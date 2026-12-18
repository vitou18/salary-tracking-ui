import { api } from '@/api/client';
import type {
  Envelope,
  Expense,
  ExpenseFilters,
  MonthlyReport,
  Paged,
  ReportHistory,
} from '@/api/types';

/** docs/api/reports.md §2: day by day, category by category. No month = the user's own. */
export async function getMonthlyReport(month?: string): Promise<MonthlyReport> {
  const params = month ? { month } : undefined;
  return (await api.get<Envelope<MonthlyReport>>('/reports/monthly', { params })).data.data;
}

/** reports.md §4: `months` months, the last of them `endingWith`. */
export async function getReportHistory(endingWith: string, months = 6): Promise<ReportHistory> {
  return (
    await api.get<Envelope<ReportHistory>>('/reports/history', { params: { endingWith, months } })
  ).data.data;
}

/** expenses.md §3: newest first, one page. Empty filters are left out (an unknown one is a 422). */
export async function listExpenses(
  filters: ExpenseFilters,
  page: number,
  pageSize = 20,
): Promise<Paged<Expense>> {
  return (
    await api.get<Paged<Expense>>('/expenses', { params: { ...clean(filters), page, pageSize } })
  ).data;
}

/**
 * reports.md §5: the CSV of the rows the filters match, and the filename the server chose
 * (read from Content-Disposition, not invented here).
 */
export async function exportCsv(
  filters: ExpenseFilters,
): Promise<{ blob: Blob; filename: string }> {
  const res = await api.get<Blob>('/reports/export', {
    params: clean(filters),
    responseType: 'blob',
    headers: { Accept: 'text/csv' },
  });
  const disposition = String(res.headers['content-disposition'] ?? '');
  const filename =
    /filename="?([^";]+)"?/.exec(disposition)?.[1] ??
    `salary-tracking-${filters.month ?? 'all'}.csv`;
  return { blob: res.data, filename };
}

function clean(filters: ExpenseFilters): ExpenseFilters {
  return Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== ''),
  ) as ExpenseFilters;
}
