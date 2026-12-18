import { api } from '@/api/client';
import type {
  Envelope,
  Expense,
  ExpenseBody,
  ExpensePatch,
  RecurringExpense,
  RecurringExpenseBody,
} from '@/api/types';

/** docs/api/expenses.md §3–4. */

export async function getExpense(id: string): Promise<Expense> {
  return (await api.get<Envelope<Expense>>(`/expenses/${id}`)).data.data;
}

export async function createExpense(body: ExpenseBody): Promise<Expense> {
  return (await api.post<Envelope<Expense>>('/expenses', body)).data.data;
}

/** Currency and amount go together, or not at all (§3). */
export async function updateExpense(id: string, patch: ExpensePatch): Promise<Expense> {
  return (await api.patch<Envelope<Expense>>(`/expenses/${id}`, patch)).data.data;
}

/** Permanent: an expense is the history (§3). */
export async function deleteExpense(id: string): Promise<void> {
  await api.delete(`/expenses/${id}`);
}

export async function createRecurringExpense(
  body: RecurringExpenseBody,
): Promise<RecurringExpense> {
  return (await api.post<Envelope<RecurringExpense>>('/recurring-expenses', body)).data.data;
}
