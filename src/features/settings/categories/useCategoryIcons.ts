import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { listCategories } from './api';

/**
 * Category id → its uploaded icon (a filename), for the screens whose data names a category
 * but not its icon: the dashboard, reports and spending rows carry only `color`
 * (dashboard.md §7, reports.md §2, expenses.md). Archived ones included, because past months
 * still show them. One list, cached and shared; every category write refreshes it.
 */
export function useCategoryIcons(): Map<string, string> {
  const { data } = useQuery({
    queryKey: queryKeys.categories(true),
    queryFn: () => listCategories(true),
  });
  const icons = new Map<string, string>();
  for (const c of data ?? []) if (c.icon) icons.set(c.id, c.icon);
  return icons;
}
