/** Every TanStack Query key in one place, so invalidation never misses a spelling. */
export const queryKeys = {
  me: ['me'] as const,
  sessions: ['auth', 'sessions'] as const,
  incomeSettings: ['income', 'settings'] as const,
  monthlyIncomes: (year: number) => ['income', 'monthly', year] as const,
  incomeForMonth: (month: string) => ['income', 'month', month] as const,
  /** Everything income: invalidate after any income write. */
  income: ['income'] as const,
  alertSettings: ['alerts', 'settings'] as const,
  categories: (includeArchived: boolean) => ['categories', { includeArchived }] as const,
  /** Every category list: invalidate after any category write. */
  allCategories: ['categories'] as const,
  dashboard: (month: string | null) => ['dashboard', month] as const,
  /** Every dashboard figure: invalidate after any spending, income or category write. */
  allDashboards: ['dashboard'] as const,
  monthlyReport: (month: string | null) => ['reports', 'monthly', month] as const,
  reportHistory: (endingWith: string) => ['reports', 'history', endingWith] as const,
  /** Every report: invalidate after any spending, income or category write. */
  allReports: ['reports'] as const,
  expenseList: (filters: object, page: number) => ['expenses', 'list', filters, page] as const,
  expense: (id: string) => ['expenses', 'one', id] as const,
  /** Every spending list and item: invalidate after any spending write. */
  allExpenses: ['expenses'] as const,
};
