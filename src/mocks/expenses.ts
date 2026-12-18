import { http, HttpResponse } from 'msw';
import {
  PAYMENT_METHODS,
  type Currency,
  type Envelope,
  type Expense,
  type ExpenseBody,
  type Paged,
  type PaymentMethod,
  type RecurringExpense,
  type RecurringExpenseBody,
} from '@/api/types';
import { localDate, localTime } from '@/lib/date';
import { addMonths, currentMonth } from '@/lib/month';
import { getDb, saveDb, type MockUser, type StoredExpense, type StoredRecurring } from './db';
import { expenseView } from './dashboard';
import { API, apiError, csrfFailed, invalid, withUser, type Details } from './respond';

/** docs/api/expenses.md, as a mock. The daily repeat job (§5) is not simulated. */

const expensesOf = (userId: string) => (getDb().expenses[userId] ??= []);
const repeatsOf = (userId: string) => (getDb().recurring[userId] ??= []);

/** The amount rules of §1, with the API's messages. Returns the stored form, or an issue. */
function checkAmount(currency: unknown, amount: unknown): { amount: string } | { issue: string } {
  if (currency !== 'USD' && currency !== 'KHR') return { issue: 'must be USD or KHR' };
  const s = typeof amount === 'string' ? amount : '';
  if (!/^-?\d+(\.\d+)?$/.test(s))
    return { issue: 'must be a plain number like "12.50", with no symbols or separators' };
  if (s.startsWith('-') || /^0+(\.0+)?$/.test(s)) return { issue: 'must be greater than zero' };
  const [whole, frac = ''] = s.split('.');
  if (currency === 'KHR' && frac) return { issue: 'must be a whole number of riel' };
  if (frac.length > 2) return { issue: 'must have at most 2 decimal places' };
  const w = whole!.replace(/^0+(?=\d)/, '');
  return { amount: currency === 'USD' ? `${w}.${frac.padEnd(2, '0')}` : w };
}

type Fields = Partial<{
  categoryId: unknown;
  name: unknown;
  currency: unknown;
  amount: unknown;
  spentAt: unknown;
  paymentMethod: unknown;
  note: unknown;
  dayOfMonth: unknown;
  active: unknown;
}>;

/**
 * Checks what a create or patch sends. `required` names the fields a create must have.
 * Answers an error Response, or the cleaned values.
 */
function check(user: MockUser, body: Fields, required: boolean) {
  const details: Details = [];
  const out: Partial<StoredExpense & StoredRecurring> = {};

  if (required || body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) details.push({ field: 'name', issue: 'is required' });
    else if (name.length > 200)
      details.push({ field: 'name', issue: 'must be at most 200 characters' });
    else out.name = name;
  }
  if (!required && (body.currency === undefined) !== (body.amount === undefined)) {
    details.push({
      field: body.currency === undefined ? 'amount' : 'currency',
      issue: 'send amount and currency together, so the amount can be checked against it',
    });
  } else if (required || body.amount !== undefined) {
    const r = checkAmount(body.currency, body.amount);
    if ('issue' in r)
      details.push({
        field: body.currency === 'USD' || body.currency === 'KHR' ? 'amount' : 'currency',
        issue: r.issue,
      });
    else Object.assign(out, { currency: body.currency as Currency, amount: r.amount });
  }
  if (body.paymentMethod !== undefined) {
    if (!PAYMENT_METHODS.includes(body.paymentMethod as PaymentMethod))
      details.push({
        field: 'paymentMethod',
        issue: `must be one of: ${PAYMENT_METHODS.join(', ')}`,
      });
    else out.paymentMethod = body.paymentMethod as PaymentMethod;
  }
  if (body.note !== undefined) {
    if (body.note !== null && typeof body.note !== 'string')
      details.push({ field: 'note', issue: 'must be text or null' });
    else out.note = typeof body.note === 'string' && body.note.trim() ? body.note.trim() : null;
  }
  if (body.spentAt !== undefined) {
    const t = typeof body.spentAt === 'string' ? Date.parse(body.spentAt) : NaN;
    if (Number.isNaN(t) || !/(Z|[+-]\d\d:?\d\d)$/.test(String(body.spentAt)))
      details.push({ field: 'spentAt', issue: 'must be an ISO 8601 instant with an offset' });
    else out.spentAt = new Date(t).toISOString();
  }
  if (body.dayOfMonth !== undefined) {
    const d = Number(body.dayOfMonth);
    if (!Number.isInteger(d) || d < 1 || d > 28)
      details.push({ field: 'dayOfMonth', issue: 'must be between 1 and 28' });
    else out.dayOfMonth = d;
  }
  if (body.active !== undefined) out.active = Boolean(body.active);

  if (required || body.categoryId !== undefined) {
    const c = (getDb().categories[user.me.id] ?? []).find((x) => x.id === body.categoryId);
    if (!c) return { error: apiError(404, 'NOT_FOUND', 'No such category.') };
    if (c.archived)
      return {
        error: apiError(409, 'CONFLICT', 'That category is archived. Restore it to use it again.', [
          { field: 'categoryId', issue: 'is archived' },
        ]),
      };
    out.categoryId = c.id;
  }
  if (details.length) return { error: invalid(details) };
  return { out };
}

/** Where the instant falls for this user (§2). */
const placed = (user: MockUser, spentAt: string) => ({
  localDate: localDate(user.me.timezone, new Date(spentAt)),
  localTime: localTime(user.me.timezone, new Date(spentAt)),
});

const LIST_PARAMS = new Set(['month', 'categoryId', 'currency', 'q', 'sort', 'page', 'pageSize']);
const SORTS: Record<string, (a: StoredExpense, b: StoredExpense) => number> = {
  spentAt: (a, b) => a.spentAt.localeCompare(b.spentAt),
  amount: (a, b) => Number(a.amount) - Number(b.amount),
  name: (a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()),
  createdAt: (a, b) => a.createdAt.localeCompare(b.createdAt),
};

const notFound = () => apiError(404, 'NOT_FOUND', 'No such expense.');

function repeatView(user: MockUser, r: StoredRecurring): RecurringExpense {
  const { categoryId, ...rest } = r;
  const c = (getDb().categories[user.me.id] ?? []).find((x) => x.id === categoryId);
  const thisMonth = currentMonth(user.me.timezone);
  const day = String(r.dayOfMonth).padStart(2, '0');
  const month = r.lastRunMonth && r.lastRunMonth >= thisMonth ? addMonths(thisMonth, 1) : thisMonth;
  return {
    ...rest,
    nextRunOn: r.active ? `${month}-${day}` : null,
    category: {
      id: categoryId,
      name: c?.name ?? '',
      color: c?.color ?? '#64748b',
      archived: c?.archived ?? false,
    },
  };
}

export const expenseHandlers = [
  http.get(`${API}/expenses`, ({ request }) =>
    withUser((user) => {
      const q = new URL(request.url).searchParams;
      const unknown = [...q.keys()].filter((k) => !LIST_PARAMS.has(k));
      if (unknown.length)
        return invalid(unknown.map((field) => ({ field, issue: 'is not a known filter' })));
      const sortParam = q.get('sort') ?? '-spentAt';
      const sort = SORTS[sortParam.replace(/^-/, '')];
      if (!sort)
        return invalid([
          { field: 'sort', issue: `must be one of: ${Object.keys(SORTS).join(', ')}` },
        ]);
      const page = Number(q.get('page') ?? 1);
      const pageSize = Number(q.get('pageSize') ?? 20);
      if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100)
        return invalid([{ field: 'pageSize', issue: 'must be between 1 and 100' }]);

      const month = q.get('month');
      const categoryId = q.get('categoryId');
      const currency = q.get('currency');
      const text = q.get('q')?.toLowerCase();
      const rows = expensesOf(user.me.id)
        .filter(
          (e) =>
            (!month || e.localDate.startsWith(`${month}-`)) &&
            (!categoryId || e.categoryId === categoryId) &&
            (!currency || e.currency === currency) &&
            (!text || e.name.toLowerCase().includes(text)),
        )
        .sort((a, b) => (sortParam.startsWith('-') ? -sort(a, b) : sort(a, b)));
      return HttpResponse.json<Paged<Expense>>({
        data: rows
          .slice((page - 1) * pageSize, page * pageSize)
          .map((e) => expenseView(user.me.id, e)),
        meta: { page, pageSize, total: rows.length },
      });
    }),
  ),

  http.get(`${API}/expenses/:id`, ({ params }) =>
    withUser((user) => {
      const e = expensesOf(user.me.id).find((x) => x.id === params.id);
      return e
        ? HttpResponse.json<Envelope<Expense>>({ data: expenseView(user.me.id, e) })
        : notFound();
    }),
  ),

  http.post(`${API}/expenses`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as ExpenseBody;
    return withUser((user) => {
      const r = check(user, body, true);
      if ('error' in r) return r.error;
      const now = new Date().toISOString();
      const spentAt = r.out.spentAt ?? now;
      const e: StoredExpense = {
        id: crypto.randomUUID(),
        name: r.out.name!,
        currency: r.out.currency!,
        amount: r.out.amount!,
        spentAt,
        ...placed(user, spentAt),
        paymentMethod: r.out.paymentMethod ?? 'cash',
        note: r.out.note ?? null,
        categoryId: r.out.categoryId!,
        recurringId: null,
        createdAt: now,
        updatedAt: now,
      };
      expensesOf(user.me.id).push(e);
      saveDb();
      return HttpResponse.json<Envelope<Expense>>(
        { data: expenseView(user.me.id, e) },
        { status: 201 },
      );
    });
  }),

  http.patch(`${API}/expenses/:id`, async ({ request, params }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as Fields;
    return withUser((user) => {
      const e = expensesOf(user.me.id).find((x) => x.id === params.id);
      if (!e) return notFound();
      if (!Object.keys(body).length)
        return invalid([{ field: '', issue: 'give at least one field to change' }]);
      const r = check(user, body, false);
      if ('error' in r) return r.error;
      Object.assign(e, r.out, r.out.spentAt ? placed(user, r.out.spentAt) : {}, {
        updatedAt: new Date().toISOString(),
      });
      saveDb();
      return HttpResponse.json<Envelope<Expense>>({ data: expenseView(user.me.id, e) });
    });
  }),

  // Gone for good: an expense is the history (§3).
  http.delete(`${API}/expenses/:id`, ({ request, params }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    return withUser((user) => {
      const list = expensesOf(user.me.id);
      if (!list.some((x) => x.id === params.id)) return notFound();
      getDb().expenses[user.me.id] = list.filter((x) => x.id !== params.id);
      saveDb();
      return new HttpResponse(null, { status: 204 });
    });
  }),

  http.get(`${API}/recurring-expenses`, ({ request }) =>
    withUser((user) => {
      const active = new URL(request.url).searchParams.get('active');
      const list = repeatsOf(user.me.id)
        .filter((r) => active === null || String(r.active) === active)
        .sort((a, b) => a.dayOfMonth - b.dayOfMonth || a.name.localeCompare(b.name))
        .map((r) => repeatView(user, r));
      return HttpResponse.json<Paged<RecurringExpense>>({
        data: list,
        meta: { page: 1, pageSize: list.length, total: list.length },
      });
    }),
  ),

  http.post(`${API}/recurring-expenses`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as RecurringExpenseBody;
    return withUser((user) => {
      const r = check(user, body, true);
      if ('error' in r) return r.error;
      if (r.out.dayOfMonth === undefined)
        return invalid([{ field: 'dayOfMonth', issue: 'must be between 1 and 28' }]);
      const now = new Date().toISOString();
      const thisMonth = currentMonth(user.me.timezone);
      const today = Number(localDate(user.me.timezone).slice(8));
      const repeat: StoredRecurring = {
        id: crypto.randomUUID(),
        name: r.out.name!,
        currency: r.out.currency!,
        amount: r.out.amount!,
        dayOfMonth: r.out.dayOfMonth,
        paymentMethod: r.out.paymentMethod ?? 'cash',
        active: r.out.active ?? true,
        // Never back-fills a day that has already arrived (§4): this month counts as done.
        lastRunMonth: r.out.dayOfMonth <= today ? thisMonth : null,
        categoryId: r.out.categoryId!,
        createdAt: now,
        updatedAt: now,
      };
      repeatsOf(user.me.id).push(repeat);
      saveDb();
      return HttpResponse.json<Envelope<RecurringExpense>>(
        { data: repeatView(user, repeat) },
        { status: 201 },
      );
    });
  }),

  http.patch(`${API}/recurring-expenses/:id`, async ({ request, params }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as Fields;
    return withUser((user) => {
      const repeat = repeatsOf(user.me.id).find((x) => x.id === params.id);
      if (!repeat) return apiError(404, 'NOT_FOUND', 'No such repeat.');
      if (!Object.keys(body).length)
        return invalid([{ field: '', issue: 'give at least one field to change' }]);
      const r = check(user, body, false);
      if ('error' in r) return r.error;
      Object.assign(repeat, r.out, { updatedAt: new Date().toISOString() });
      saveDb();
      return HttpResponse.json<Envelope<RecurringExpense>>({ data: repeatView(user, repeat) });
    });
  }),

  // The rule goes; the spending it created stays, no longer linked (§4).
  http.delete(`${API}/recurring-expenses/:id`, ({ request, params }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    return withUser((user) => {
      const list = repeatsOf(user.me.id);
      if (!list.some((x) => x.id === params.id))
        return apiError(404, 'NOT_FOUND', 'No such repeat.');
      getDb().recurring[user.me.id] = list.filter((x) => x.id !== params.id);
      for (const e of expensesOf(user.me.id)) if (e.recurringId === params.id) e.recurringId = null;
      saveDb();
      return new HttpResponse(null, { status: 204 });
    });
  }),
];
