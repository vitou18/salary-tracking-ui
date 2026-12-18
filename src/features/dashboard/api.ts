import { api } from '@/api/client';
import type { Dashboard, Envelope } from '@/api/types';

/** docs/api/dashboard.md: the whole home screen from one instant. No month = the user's own. */
export async function getDashboard(month?: string): Promise<Dashboard> {
  const params = month ? { month } : undefined;
  return (await api.get<Envelope<Dashboard>>('/dashboard', { params })).data.data;
}
