/** Every TanStack Query key in one place, so invalidation never misses a spelling. */
export const queryKeys = {
  me: ['me'] as const,
  sessions: ['auth', 'sessions'] as const,
};
