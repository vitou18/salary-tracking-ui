import { api } from '@/api/client';
import type {
  Category,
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

/** Deleted when never used, archived otherwise; the body says which (§1). */
export async function deleteCategory(id: string): Promise<CategoryDeleteResult> {
  return (await api.delete<Envelope<CategoryDeleteResult>>(`/categories/${id}`)).data.data;
}
