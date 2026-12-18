import type { TFunction } from 'i18next';
import type { DashboardAlert } from '@/api/types';
import { formatMoney, toMinor } from '@/lib/money';

/**
 * The sentence for an alert. The API gives the code and the figures and leaves the words to
 * the client (alerts.md §1); the dashboard banners and the Spending alerts preview share them.
 */
export function alertText(a: DashboardAlert, t: TFunction): { title: string; children: string } {
  const money = (v: string) => formatMoney(v, a.currency);
  if (a.code === 'DAILY_OVER') {
    const times = toMinor(a.actual, a.currency) / Math.max(1, toMinor(a.limit, a.currency));
    return {
      title: t('dashboard.alerts.dailyTitle'),
      children: t('dashboard.alerts.dailyBody', {
        actual: money(a.actual),
        limit: money(a.limit),
        times: (Math.floor(times * 10) / 10).toFixed(1),
      }),
    };
  }
  if (a.code === 'CATEGORY_OVER')
    return {
      title: t('dashboard.alerts.categoryTitle', { name: a.categoryName }),
      children: t('dashboard.alerts.categoryBody', {
        actual: money(a.actual),
        limit: money(a.limit),
      }),
    };
  return {
    title: t('dashboard.alerts.thresholdTitle', { pct: a.thresholdPct }),
    children: t('dashboard.alerts.thresholdBody', {
      actual: money(a.actual),
      limit: money(a.limit),
      pct: a.thresholdPct,
    }),
  };
}
