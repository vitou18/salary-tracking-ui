import { api } from '@/api/client';
import type { Envelope, IncomeSettings, IncomeSettingsBody } from '@/api/types';

/** docs/api/income.md §2. PUT replaces the whole setting: send every currency still earned. */
export async function putIncomeSettings(body: IncomeSettingsBody): Promise<IncomeSettings> {
  return (await api.put<Envelope<IncomeSettings>>('/income-settings', body)).data.data;
}
