import { http, HttpResponse } from 'msw';
import { categoryHandlers } from './categories';
import { alertHandlers } from './alerts';
import { dashboardHandlers } from './dashboard';
import { expenseHandlers } from './expenses';
import { reportHandlers } from './reports';
import { uploadHandlers } from './uploads';
import { imageFilename } from './imageName';
import { API, apiError, csrfFailed, invalid, userAgentOf, withUser, type Details } from './respond';
import type {
  Envelope,
  IncomeSettings,
  IncomeForMonth,
  IncomeSettingsBody,
  MonthAmount,
  MonthlyIncome,
  LoginBody,
  Me,
  Paged,
  RegisterBody,
  Session,
} from '@/api/types';
import { parseAmountInput } from '@/lib/money';
import { defaultAlertSettings, defaultCategories, getDb, saveDb, startSession } from './db';

/**
 * Mock API, written from the docs pack in docs/api/ (status codes, bodies and messages as the
 * docs give them). Each module adds its handlers when its slice is built.
 */
export { API, apiError, sessionExpired } from './respond';

const passwordIssue = (password: string): string | null =>
  password.length < 12
    ? 'must be at least 12 characters'
    : password.length > 256
      ? 'must be at most 256 characters'
      : password.trim() === ''
        ? 'must not be only spaces'
        : null;

const publicSession = (s: Session & { userId?: string }): Session => {
  const { userId, ...rest } = s;
  void userId;
  return { ...rest, current: s.id === getDb().currentSessionId };
};

const authHandlers = [
  http.post(`${API}/auth/register`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as RegisterBody;
    const email = body.email?.trim().toLowerCase() ?? '';
    const details: Details = [];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      details.push({ field: 'email', issue: 'must be an email address' });
    if (!body.fullName?.trim()) details.push({ field: 'fullName', issue: 'is required' });
    const pw = passwordIssue(body.password ?? '');
    if (pw) details.push({ field: 'password', issue: pw });
    if (details.length) return invalid(details);

    const db = getDb();
    if (db.users.some((u) => u.me.email === email)) {
      return apiError(409, 'CONFLICT', 'That email already has an account.', [
        { field: 'email', issue: 'already has an account' },
      ]);
    }
    const me: Me = {
      id: crypto.randomUUID(),
      email,
      fullName: body.fullName.trim(),
      defaultCurrency: body.defaultCurrency ?? 'USD',
      language: body.language ?? 'en',
      timezone: body.timezone ?? 'Asia/Phnom_Penh',
      darkMode: false,
      avatar: null,
      createdAt: new Date().toISOString(),
    };
    db.users.push({ me, password: body.password });
    db.income[me.id] = { mode: 'fixed', payday: 1, defaults: [], updatedAt: me.createdAt };
    // Six default categories, in the same transaction as the account (categories.md §7.1).
    db.categories[me.id] = defaultCategories(me.createdAt);
    db.expenses[me.id] = [];
    db.recurring[me.id] = [];
    db.alertSettings[me.id] = defaultAlertSettings(me.createdAt);
    startSession(me.id, userAgentOf(request));
    return HttpResponse.json<Envelope<Me>>({ data: me }, { status: 201 });
  }),

  http.post(`${API}/auth/login`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as LoginBody;
    const user = getDb().users.find(
      (u) => u.me.email === body.email?.trim().toLowerCase() && u.password === body.password,
    );
    if (!user) return apiError(401, 'INVALID_CREDENTIALS', 'That email or password is not right.');
    startSession(user.me.id, userAgentOf(request));
    return HttpResponse.json<Envelope<Me>>({ data: user.me });
  }),

  http.post(`${API}/auth/logout`, ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    return withUser(() => {
      const db = getDb();
      db.sessions = db.sessions.filter((s) => s.id !== db.currentSessionId);
      db.currentSessionId = null;
      saveDb();
      return new HttpResponse(null, { status: 204 });
    });
  }),

  http.get(`${API}/auth/sessions`, () =>
    withUser((user) => {
      const list = getDb()
        .sessions.filter((s) => s.userId === user.me.id)
        .sort((a, b) => b.lastSeenAt.localeCompare(a.lastSeenAt))
        .map(publicSession);
      return HttpResponse.json<Paged<Session>>({
        data: list,
        meta: { page: 1, pageSize: list.length, total: list.length },
      });
    }),
  ),

  http.delete(`${API}/auth/sessions/:id`, ({ request, params }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    return withUser((user) => {
      const db = getDb();
      const target = db.sessions.find((s) => s.id === params.id && s.userId === user.me.id);
      if (!target) return apiError(404, 'NOT_FOUND', 'No such session.');
      db.sessions = db.sessions.filter((s) => s.id !== target.id);
      if (db.currentSessionId === target.id) db.currentSessionId = null;
      saveDb();
      return new HttpResponse(null, { status: 204 });
    });
  }),

  http.post(`${API}/auth/forgot-password`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const { email } = (await request.json()) as { email?: string };
    const db = getDb();
    const user = db.users.find((u) => u.me.email === email?.trim().toLowerCase());
    if (user) {
      // One live link per account (auth.md §5): replace any earlier token.
      for (const [t, id] of Object.entries(db.resetTokens))
        if (id === user.me.id) delete db.resetTokens[t];
      const token = crypto.randomUUID();
      db.resetTokens[token] = user.me.id;
      saveDb();
      console.info(`[mock API] reset link: /reset-password?token=${token}`);
    }
    return HttpResponse.json({
      data: { message: 'If that address has an account, a reset link is on its way.' },
    });
  }),

  http.post(`${API}/auth/reset-password`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const { token = '', password = '' } = (await request.json()) as {
      token?: string;
      password?: string;
    };
    const db = getDb();
    const userId = db.resetTokens[token];
    if (!userId) {
      return apiError(
        401,
        'INVALID_CREDENTIALS',
        'That reset link is not valid. Ask for a new one.',
      );
    }
    const pw = passwordIssue(password);
    if (pw) return invalid([{ field: 'password', issue: pw }]);
    const user = db.users.find((u) => u.me.id === userId)!;
    user.password = password;
    delete db.resetTokens[token];
    // Every session of the account goes, the one that asked included (auth.md §2).
    db.sessions = db.sessions.filter((s) => s.userId !== userId);
    if (!db.sessions.some((s) => s.id === db.currentSessionId)) db.currentSessionId = null;
    saveDb();
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(`${API}/me`, () =>
    withUser((user) => HttpResponse.json<Envelope<Me>>({ data: user.me })),
  ),

  // profile.md §2: send only what changes; the schema is strict and the email is not in it.
  http.patch(`${API}/me`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as Record<string, unknown>;
    return withUser((user) => {
      const allowed = ['fullName', 'defaultCurrency', 'language', 'timezone', 'darkMode', 'avatar'];
      const details: Details = Object.keys(body)
        .filter((k) => !allowed.includes(k))
        .map((k) => ({ field: k, issue: 'is not a field you can change' }));
      const known = Object.keys(body).filter((k) => allowed.includes(k));
      if (!known.length)
        details.push({ field: '(body)', issue: 'give at least one field to change' });
      const { fullName, defaultCurrency, language, timezone, darkMode } = body;
      if ('fullName' in body && (typeof fullName !== 'string' || !fullName.trim()))
        details.push({ field: 'fullName', issue: 'must not be empty' });
      if ('defaultCurrency' in body && defaultCurrency !== 'USD' && defaultCurrency !== 'KHR')
        details.push({ field: 'defaultCurrency', issue: 'must be USD or KHR' });
      if ('language' in body && language !== 'en' && language !== 'km')
        details.push({ field: 'language', issue: 'must be en or km' });
      if ('darkMode' in body && typeof darkMode !== 'boolean')
        details.push({ field: 'darkMode', issue: 'must be true or false' });
      if ('timezone' in body) {
        let ok = typeof timezone === 'string';
        try {
          if (ok) new Intl.DateTimeFormat('en', { timeZone: timezone as string });
        } catch {
          ok = false;
        }
        if (!ok) details.push({ field: 'timezone', issue: 'must be an IANA time zone name' });
      }
      // Same rule as a category icon -- a bare filename, never a URL (profile.md §2).
      let avatar: string | null = null;
      if ('avatar' in body && body.avatar !== null) {
        const result = imageFilename(body.avatar);
        if ('issue' in result) details.push({ field: 'avatar', issue: result.issue });
        else avatar = result.name;
      }
      if (details.length) return invalid(details);
      user.me = {
        ...user.me,
        ...(known.includes('fullName') ? { fullName: (fullName as string).trim() } : {}),
        ...(known.includes('defaultCurrency')
          ? { defaultCurrency: defaultCurrency as Me['defaultCurrency'] }
          : {}),
        ...(known.includes('language') ? { language: language as Me['language'] } : {}),
        ...(known.includes('timezone') ? { timezone: timezone as string } : {}),
        ...(known.includes('darkMode') ? { darkMode: darkMode as boolean } : {}),
        ...(known.includes('avatar') ? { avatar } : {}),
      };
      saveDb();
      return HttpResponse.json<Envelope<Me>>({ data: user.me });
    });
  }),

  // profile.md §4: current password required; every other session is signed out.
  http.put(`${API}/me/password`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const { currentPassword = '', newPassword = '' } = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };
    return withUser((user) => {
      if (currentPassword !== user.password)
        return apiError(401, 'INVALID_CREDENTIALS', 'That email or password is not right.');
      const localPart = user.me.email.split('@')[0]!.toLowerCase();
      const issue =
        newPassword === currentPassword
          ? 'must be different from the current password'
          : (passwordIssue(newPassword) ??
            (localPart.length >= 3 && newPassword.toLowerCase().includes(localPart)
              ? 'must not contain your email address'
              : null));
      if (issue) return invalid([{ field: 'newPassword', issue }]);
      const db = getDb();
      user.password = newPassword;
      db.sessions = db.sessions.filter(
        (s) => s.userId !== user.me.id || s.id === db.currentSessionId,
      );
      saveDb();
      return new HttpResponse(null, { status: 204 });
    });
  }),
];

const incomeHandlers = [
  http.get(`${API}/income-settings`, () =>
    withUser((user) =>
      HttpResponse.json<Envelope<IncomeSettings>>({ data: getDb().income[user.me.id]! }),
    ),
  ),

  http.put(`${API}/income-settings`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as IncomeSettingsBody;
    return withUser((user) => {
      const details: Details = [];
      if (!Number.isInteger(body.payday) || body.payday < 1 || body.payday > 28)
        details.push({ field: 'payday', issue: 'must be a whole number from 1 to 28' });
      body.defaults.forEach((d, i) => {
        const ok = d.currency === 'USD' ? /^\d+(\.\d{1,2})?$/ : /^\d+$/;
        if (!ok.test(d.amount))
          details.push({
            field: `defaults.${i}.amount`,
            issue:
              d.currency === 'KHR'
                ? 'must be a whole number of riel'
                : 'must be an amount like "12.50", with no symbols or separators',
          });
      });
      if (details.length) return invalid(details);
      const settings: IncomeSettings = {
        mode: body.mode,
        payday: body.payday,
        defaults: body.defaults.map((d) => ({
          currency: d.currency,
          amount: parseAmountInput(d.amount, d.currency) ?? d.amount,
        })),
        updatedAt: new Date().toISOString(),
      };
      getDb().income[user.me.id] = settings;
      saveDb();
      return HttpResponse.json<Envelope<IncomeSettings>>({ data: settings });
    });
  }),
];

const MONTH_RE = /^(20\d\d|2100)-(0[1-9]|1[0-2])$/;
const monthsOf = (userId: string) => (getDb().monthly[userId] ??= []);

function amountIssue(a: MonthAmount): string | null {
  if (a.currency === 'KHR' && !/^\d+$/.test(a.amount)) return 'must be a whole number of riel';
  if (a.currency === 'USD' && !/^\d+(\.\d{1,2})?$/.test(a.amount))
    return 'must be an amount like "12.50", with no symbols or separators';
  return null;
}

const monthlyHandlers = [
  http.get(`${API}/monthly-incomes`, ({ request }) =>
    withUser((user) => {
      const year =
        new URL(request.url).searchParams.get('year') ?? String(new Date().getFullYear());
      const list = monthsOf(user.me.id)
        .filter((m) => m.month.startsWith(`${year}-`))
        .sort((a, b) => a.month.localeCompare(b.month));
      return HttpResponse.json<Paged<MonthlyIncome>>({
        data: list,
        meta: { page: 1, pageSize: list.length, total: list.length },
      });
    }),
  ),

  http.get(`${API}/monthly-incomes/:month`, ({ params }) =>
    withUser((user) => {
      const found = monthsOf(user.me.id).find((m) => m.month === params.month);
      return found
        ? HttpResponse.json<Envelope<MonthlyIncome>>({ data: found })
        : apiError(404, 'NOT_FOUND', 'That month has no override.');
    }),
  ),

  http.put(`${API}/monthly-incomes/:month`, async ({ request, params }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const month = String(params.month);
    const body = (await request.json()) as { amounts?: MonthAmount[] };
    return withUser((user) => {
      if (!MONTH_RE.test(month))
        return invalid([
          { field: 'month', issue: 'must be a month like 2026-12, between 2000 and 2100' },
        ]);
      const amounts = body.amounts ?? [];
      if (!amounts.length)
        return invalid([
          {
            field: 'amounts',
            issue: 'give at least one amount, or DELETE the month to fall back to the default',
          },
        ]);
      const details = amounts.flatMap((a, i) => {
        const issue = amountIssue(a);
        return issue ? [{ field: `amounts.${i}.amount`, issue }] : [];
      });
      if (details.length) return invalid(details);
      const entry: MonthlyIncome = {
        month,
        amounts: amounts.map((a) => ({
          currency: a.currency,
          amount: parseAmountInput(a.amount, a.currency) ?? a.amount,
          note: a.note ?? null,
        })),
      };
      const db = getDb();
      db.monthly[user.me.id] = [...monthsOf(user.me.id).filter((m) => m.month !== month), entry];
      saveDb();
      return HttpResponse.json<Envelope<MonthlyIncome>>({ data: entry });
    });
  }),

  http.delete(`${API}/monthly-incomes/:month`, ({ request, params }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    return withUser((user) => {
      const list = monthsOf(user.me.id);
      if (!list.some((m) => m.month === params.month))
        return apiError(404, 'NOT_FOUND', 'That month has no override.');
      getDb().monthly[user.me.id] = list.filter((m) => m.month !== params.month);
      saveDb();
      return new HttpResponse(null, { status: 204 });
    });
  }),

  // The rule, applied: per currency, the month's override if any, else the default.
  http.get(`${API}/income/:month`, ({ params }) =>
    withUser((user) => {
      const month = String(params.month);
      const overrides = monthsOf(user.me.id).find((m) => m.month === month)?.amounts ?? [];
      const defaults = getDb().income[user.me.id]?.defaults ?? [];
      const currencies = [...new Set([...defaults, ...overrides].map((a) => a.currency))];
      const amounts = currencies.map((currency) => {
        const o = overrides.find((a) => a.currency === currency);
        return o
          ? { currency, amount: o.amount, source: 'override' as const }
          : {
              currency,
              amount: defaults.find((a) => a.currency === currency)!.amount,
              source: 'default' as const,
            };
      });
      return HttpResponse.json<Envelope<IncomeForMonth>>({ data: { month, amounts } });
    }),
  ),
];

export const handlers = [
  ...authHandlers,
  ...incomeHandlers,
  ...monthlyHandlers,
  ...categoryHandlers,
  ...dashboardHandlers,
  ...expenseHandlers,
  ...reportHandlers,
  ...alertHandlers,
  ...uploadHandlers,
];
