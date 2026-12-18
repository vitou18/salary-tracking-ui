/** Every TanStack Query key in one place, so invalidation never misses a spelling. */
export const queryKeys = {
  me: ['me'] as const,
  sessions: ['auth', 'sessions'] as const,
  incomeSettings: ['income', 'settings'] as const,
  monthlyIncomes: (year: number) => ['income', 'monthly', year] as const,
  incomeForMonth: (month: string) => ['income', 'month', month] as const,
  /** Everything income: invalidate after any income write. */
  income: ['income'] as const,
};
