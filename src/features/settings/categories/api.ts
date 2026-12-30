import { api } from '@/api/client';
import type {
  Category,
  CategoryOrderBody,
  CategoryBody,
  CategoryDeleteResult,
  CategoryPatch,
  Envelope,
  Paged,
} from '@/api/types';

/** docs/api/categories.md §2. */

/** Archived ones only when asked: report filters want them, pickers do not. */
export async function listCategories(includeArchived = false): Promise<Category[]> {
  const params = includeArchived ? { includeArchived: true } : undefined;
  return (await api.get<Paged<Category>>('/categories', { params })).data.data;
}

export async function createCategory(body: CategoryBody): Promise<Category> {
  return (await api.post<Envelope<Category>>('/categories', body)).data.data;
}

export async function updateCategory(id: string, patch: CategoryPatch): Promise<Category> {
  return (await api.patch<Envelope<Category>>(`/categories/${id}`, patch)).data.data;
}

/**
 * The whole order in one request, top first (§2).
 *
 * Not a PATCH per moved row: that leaves the list half-reordered when one of them fails, and two
 * drags racing interleave into an order nobody chose. Answers the complete list -- archived
 * included, because anything left out of `ids` is renumbered after those listed.
 */
export async function reorderCategories(ids: string[]): Promise<Category[]> {
  const body: CategoryOrderBody = { ids };
  return (await api.put<Paged<Category>>('/categories/order', body)).data.data;
}

/** Deleted when never used, archived otherwise; the body says which (§1). */
export async function deleteCategory(id: string): Promise<CategoryDeleteResult> {
  return (await api.delete<Envelope<CategoryDeleteResult>>(`/categories/${id}`)).data.data;
}
