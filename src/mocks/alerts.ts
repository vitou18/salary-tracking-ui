import { http, HttpResponse } from 'msw';
import type { AlertSettings, AlertSettingsBody, CurrentAlerts, Envelope } from '@/api/types';
import { currentMonth, type MonthKey } from '@/lib/month';
import { defaultAlertSettings, getDb, saveDb } from './db';
import { dashboard } from './dashboard';
import { API, csrfFailed, invalid, withUser, type Details } from './respond';
import { MONTH_RE } from './summary';

/** docs/api/alerts.md, as a mock: the settings row, and the alerts of the moment. */

const FIELDS = new Set([
  'dailyLimitMode',
  'dailyLimitCustom',
  'notifyDailyOver',
  'notifyCategoryOver',
  'monthlyThresholdPct',
]);
const PCTS = [50, 80, 90, 100];

/** The refusals of §4, with the API's field paths. */
function check(body: Record<string, unknown>): Details {
  const details: Details = [];
  for (const k of Object.keys(body))
    if (!FIELDS.has(k)) details.push({ field: k, issue: 'is not a known field' });
  if (body.dailyLimitMode !== 'auto' && body.dailyLimitMode !== 'custom')
    details.push({ field: 'dailyLimitMode', issue: 'must be auto or custom' });
  for (const k of ['notifyDailyOver', 'notifyCategoryOver'])
    if (typeof body[k] !== 'boolean') details.push({ field: k, issue: 'must be true or false' });
  if (!PCTS.includes(body.monthlyThresholdPct as number))
    details.push({ field: 'monthlyThresholdPct', issue: 'must be one of 50, 80, 90, 100' });

  const custom = Array.isArray(body.dailyLimitCustom) ? body.dailyLimitCustom : null;
  if (!custom) details.push({ field: 'dailyLimitCustom', issue: 'must be a list' });
  else {
    if (body.dailyLimitMode === 'custom' && custom.length === 0)
      details.push({
        field: 'dailyLimitCustom',
        issue: 'give at least one amount in custom mode; an empty list would mean no limit at all',
      });
    const seen = new Set<string>();
    custom.forEach((entry: { currency?: unknown; amount?: unknown }, i) => {
      const { currency, amount } = entry ?? {};
      if (currency !== 'USD' && currency !== 'KHR') {
        details.push({ field: `dailyLimitCustom.${i}.currency`, issue: 'must be USD or KHR' });
        return;
      }
      if (seen.has(currency))
        details.push({
          field: `dailyLimitCustom.${i}.currency`,
          issue: `appears twice; give at most one ${currency} amount`,
        });
      seen.add(currency);
      const s = typeof amount === 'string' ? amount : '';
      if (currency === 'KHR' && !/^\d+$/.test(s))
        details.push({
          field: `dailyLimitCustom.${i}.amount`,
          issue: 'must be a whole number of riel',
        });
      else if (currency === 'USD' && !/^\d+(\.\d{1,2})?$/.test(s))
        details.push({
          field: `dailyLimitCustom.${i}.amount`,
          issue: 'must be an amount like "12.50", with no symbols or separators',
        });
      else if (Number(s) === 0)
        details.push({ field: `dailyLimitCustom.${i}.amount`, issue: 'must be greater than zero' });
    });
  }
  return details;
}

export const alertHandlers = [
  http.get(`${API}/alert-settings`, () =>
    withUser((user) =>
      HttpResponse.json<Envelope<AlertSettings>>({
        data: getDb().alertSettings[user.me.id] ?? defaultAlertSettings(user.me.createdAt),
      }),
    ),
  ),

  http.put(`${API}/alert-settings`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as Record<string, unknown>;
    return withUser((user) => {
      const details = check(body);
      if (details.length) return invalid(details);
      const b = body as unknown as AlertSettingsBody;
      const settings: AlertSettings = {
        dailyLimitMode: b.dailyLimitMode,
        dailyLimitCustom: b.dailyLimitCustom.map((m) => ({
          currency: m.currency,
          amount: m.currency === 'USD' ? Number(m.amount).toFixed(2) : String(Number(m.amount)),
        })),
        notifyDailyOver: b.notifyDailyOver,
        notifyCategoryOver: b.notifyCategoryOver,
        monthlyThresholdPct: b.monthlyThresholdPct,
        updatedAt: new Date().toISOString(),
      };
      getDb().alertSettings[user.me.id] = settings;
      saveDb();
      return HttpResponse.json<Envelope<AlertSettings>>({ data: settings });
    });
  }),

  // The dashboard's own evaluator, so the two lists cannot differ (§5).
  http.get(`${API}/alerts/current`, ({ request }) =>
    withUser((user) => {
      const month =
        new URL(request.url).searchParams.get('month') ?? currentMonth(user.me.timezone);
      if (!MONTH_RE.test(month))
        return invalid([{ field: 'month', issue: 'must be a month like 2026-12' }]);
      const d = dashboard(user, month as MonthKey);
      return HttpResponse.json<Envelope<CurrentAlerts>>({
        data: { month, today: d.today, isCurrentMonth: d.isCurrentMonth, alerts: d.alerts },
      });
    }),
  ),
];
