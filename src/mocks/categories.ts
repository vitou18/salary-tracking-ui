import { http, HttpResponse } from 'msw';
import type {
  Category,
  CategoryBody,
  CategoryDeleteResult,
  CategoryPatch,
  Envelope,
  Money,
  Paged,
} from '@/api/types';
import { parseAmountInput } from '@/lib/money';
import { CATEGORY_COLORS } from '@/styles/tokens';
import { getDb, saveDb, type StoredCategory } from './db';
import { API, apiError, csrfFailed, invalid, withUser, type Details } from './respond';

/** docs/api/categories.md, as a mock. */

const PALETTE: readonly string[] = CATEGORY_COLORS.map((c) => c.hex);
const categoriesOf = (userId: string) => (getDb().categories[userId] ??= []);

/** Counts are worked out when read, as the API does. */
function withCounts(userId: string, c: StoredCategory): Category {
  const db = getDb();
  return {
    ...c,
    expenseCount: (db.expenses[userId] ?? []).filter((e) => e.categoryId === c.id).length,
    recurringCount: (db.recurring[userId] ?? []).filter((r) => r.categoryId === c.id).length,
  };
}

const sorted = (list: StoredCategory[]) =>
  [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

const notFound = () => apiError(404, 'NOT_FOUND', 'No such category.');

/** Checks the fields a POST or PATCH carries; fills `out` with the cleaned values. */
function check(
  body: Partial<CategoryBody> & { archived?: unknown },
  out: Partial<StoredCategory>,
  creating: boolean,
): Details {
  const details: Details = [];
  if (creating || body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (!name) details.push({ field: 'name', issue: 'is required' });
    else if (name.length > 60)
      details.push({ field: 'name', issue: 'must be at most 60 characters' });
    else out.name = name;
  }
  if (creating || body.color !== undefined) {
    const color = typeof body.color === 'string' ? body.color.toLowerCase() : '';
    if (!PALETTE.includes(color))
      details.push({ field: 'color', issue: `must be one of: ${PALETTE.join(', ')}` });
    else out.color = color;
  }
  if (body.budget !== undefined) {
    const budget = body.budget as Money | null;
    if (budget === null) out.budget = null;
    else if (budget.currency === 'KHR' && !/^\d+$/.test(budget.amount))
      details.push({ field: 'budget.amount', issue: 'must be a whole number of riel' });
    else {
      const amount = parseAmountInput(budget.amount, budget.currency);
      if (amount === null)
        details.push({ field: 'budget.amount', issue: 'must be an amount like "120.00"' });
      else if (/^0+(\.0+)?$/.test(amount))
        details.push({ field: 'budget.amount', issue: 'must be greater than zero' });
      else out.budget = { currency: budget.currency, amount };
    }
  }
  if (body.sortOrder !== undefined) out.sortOrder = Number(body.sortOrder);
  return details;
}

function nameTaken(userId: string, name: string, exceptId?: string) {
  const lower = name.toLowerCase();
  return categoriesOf(userId).some((c) => c.id !== exceptId && c.name.toLowerCase() === lower);
}

const conflict = (name: string) =>
  apiError(
    409,
    'CONFLICT',
    `You already have a category called ${name}. If it is archived, restore it instead of creating a second one.`,
    [{ field: 'name', issue: 'is already used by one of your categories' }],
  );

export const categoryHandlers = [
  http.get(`${API}/categories`, ({ request }) =>
    withUser((user) => {
      const all = new URL(request.url).searchParams.get('includeArchived') === 'true';
      const list = sorted(categoriesOf(user.me.id))
        .filter((c) => all || !c.archived)
        .map((c) => withCounts(user.me.id, c));
      return HttpResponse.json<Paged<Category>>({
        data: list,
        meta: { page: 1, pageSize: list.length, total: list.length },
      });
    }),
  ),

  http.get(`${API}/categories/:id`, ({ params }) =>
    withUser((user) => {
      const c = categoriesOf(user.me.id).find((x) => x.id === params.id);
      return c
        ? HttpResponse.json<Envelope<Category>>({ data: withCounts(user.me.id, c) })
        : notFound();
    }),
  ),

  http.post(`${API}/categories`, async ({ request }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as CategoryBody;
    return withUser((user) => {
      const fields: Partial<StoredCategory> = {};
      const details = check(body, fields, true);
      if (details.length) return invalid(details);
      if (nameTaken(user.me.id, fields.name!)) return conflict(fields.name!);
      const list = categoriesOf(user.me.id);
      const now = new Date().toISOString();
      const created: StoredCategory = {
        id: crypto.randomUUID(),
        name: fields.name!,
        color: fields.color!,
        budget: fields.budget ?? null,
        sortOrder: fields.sortOrder ?? Math.max(0, ...list.map((c) => c.sortOrder)) + 1,
        archived: false,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      list.push(created);
      saveDb();
      return HttpResponse.json<Envelope<Category>>(
        { data: withCounts(user.me.id, created) },
        { status: 201 },
      );
    });
  }),

  http.patch(`${API}/categories/:id`, async ({ request, params }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    const body = (await request.json()) as Omit<CategoryPatch, 'archived'> & { archived?: boolean };
    return withUser((user) => {
      const c = categoriesOf(user.me.id).find((x) => x.id === params.id);
      if (!c) return notFound();
      if (!Object.keys(body).length)
        return invalid([{ field: '', issue: 'give at least one field to change' }]);
      if (body.archived === true)
        return invalid([{ field: 'archived', issue: 'use DELETE to archive a category' }]);
      const fields: Partial<StoredCategory> = {};
      const details = check(body, fields, false);
      if (details.length) return invalid(details);
      if (fields.name && nameTaken(user.me.id, fields.name, c.id)) return conflict(fields.name);
      Object.assign(c, fields, { updatedAt: new Date().toISOString() });
      if (body.archived === false) Object.assign(c, { archived: false, archivedAt: null });
      saveDb();
      return HttpResponse.json<Envelope<Category>>({ data: withCounts(user.me.id, c) });
    });
  }),

  // Never used: deleted. Used by spending or a repeat: archived, history kept (§1).
  http.delete(`${API}/categories/:id`, ({ request, params }) => {
    const denied = csrfFailed(request);
    if (denied) return denied;
    return withUser((user) => {
      const list = categoriesOf(user.me.id);
      const c = list.find((x) => x.id === params.id);
      if (!c) return notFound();
      const counted = withCounts(user.me.id, c);
      if (counted.expenseCount + counted.recurringCount === 0) {
        getDb().categories[user.me.id] = list.filter((x) => x.id !== c.id);
        saveDb();
        return HttpResponse.json<Envelope<CategoryDeleteResult>>({
          data: { outcome: 'deleted', category: null },
        });
      }
      if (!c.archived) Object.assign(c, { archived: true, archivedAt: new Date().toISOString() });
      saveDb();
      return HttpResponse.json<Envelope<CategoryDeleteResult>>({
        data: { outcome: 'archived', category: withCounts(user.me.id, c) },
      });
    });
  }),
];
