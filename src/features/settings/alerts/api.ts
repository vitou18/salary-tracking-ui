import { api } from '@/api/client';
import type { AlertSettings, AlertSettingsBody, Envelope } from '@/api/types';

/** docs/api/alerts.md §3–5. */

export async function getAlertSettings(): Promise<AlertSettings> {
  return (await api.get<Envelope<AlertSettings>>('/alert-settings')).data.data;
}

/** PUT replaces the whole setting: a currency left out of `dailyLimitCustom` is cleared. */
export async function putAlertSettings(body: AlertSettingsBody): Promise<AlertSettings> {
  return (await api.put<Envelope<AlertSettings>>('/alert-settings', body)).data.data;
}
