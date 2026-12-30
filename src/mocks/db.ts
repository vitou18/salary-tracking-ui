import type {
  AlertSettings,
  Category,
  Currency,
  Expense,
  IncomeSettings,
  Me,
  MonthlyIncome,
  RecurringExpense,
  Session,
} from '@/api/types';
import { localDate } from '@/lib/date';
import { addMonths, currentMonth, type MonthKey } from '@/lib/month';
import { meFixture } from './fixtures';

/**
 * In-memory stand-in for the API's data, so the mock API behaves like the real one across
 * calls (register → me → logout …). In the browser it is kept in localStorage so a reload keeps
 * you signed in to the mock; that is mock data, never a real session (the real one is an
 * HttpOnly cookie the UI cannot see).
 */
export interface MockUser {
  me: Me;
  password: string;
}

interface StoredSession extends Session {
  userId: string;
}

export interface MockDb {
  users: MockUser[];
  sessions: StoredSession[];
  /** The session "cookie" of this browser. */
  currentSessionId: string | null;
  income: Record<string, IncomeSettings>;
  /** user id → months with an override */
  monthly: Record<string, MonthlyIncome[]>;
  /** user id → categories; counts are worked out from expenses and repeats when read */
  categories: Record<string, StoredCategory[]>;
  /** user id → expenses, newest last */
  expenses: Record<string, StoredExpense[]>;
  /** user id → alert settings; a missing row reads as the defaults (alerts.md §3) */
  alertSettings: Record<string, AlertSettings>;
  /** user id → monthly repeats */
  recurring: Record<string, StoredRecurring[]>;
  /** reset token → user id */
  resetTokens: Record<string, string>;
}

/** `iconUrl` is composed when read, as the API composes it. */
export type StoredCategory = Omit<Category, 'expenseCount' | 'recurringCount' | 'iconUrl'>;
export type StoredExpense = Omit<Expense, 'category'> & { categoryId: string };
export type StoredRecurring = Omit<RecurringExpense, 'category' | 'nextRunOn'> & {
  categoryId: string;
};

/** The six every account starts with (docs/api/categories.md §2, §7.1), no budgets. */
const DEFAULT_CATEGORIES = [
  ['Food', '#ef4444'],
  ['Transport', '#f59e0b'],
  ['Housing', '#3b82f6'],
  ['Utilities', '#10b981'],
  ['Health', '#8b5cf6'],
  ['Other', '#64748b'],
] as const;

export function defaultCategories(at: string): StoredCategory[] {
  return DEFAULT_CATEGORIES.map(([name, color], i) => ({
    id: crypto.randomUUID(),
    name,
    color,
    icon: null,
    budget: null,
    sortOrder: i + 1,
    archived: false,
    archivedAt: null,
    createdAt: at,
    updatedAt: at,
  }));
}

/** The row every account starts with (alerts.md §3). */
export function defaultAlertSettings(at: string): AlertSettings {
  return {
    dailyLimitMode: 'auto',
    dailyLimitCustom: [],
    notifyDailyOver: true,
    notifyCategoryOver: true,
    monthlyThresholdPct: 80,
    updatedAt: at,
  };
}

export const DEMO_PASSWORD = 'correct horse battery staple';
export const DEMO_RESET_TOKEN = 'demo-reset-token';
/** The demo's one custom month: next month, so it always shows in "Income by month". */
export function seedOverrideMonth(): MonthKey {
  return addMonths(currentMonth(meFixture.timezone), 1);
}

const STORAGE_KEY = 'st-mock-db';
const DAY = 86_400_000;

function seed(): MockDb {
  const now = Date.now();
  const iso = (ms: number) => new Date(ms).toISOString();
  return {
    users: [{ me: { ...meFixture }, password: DEMO_PASSWORD }],
    sessions: [
      {
        id: 'b7e2c1d0-0000-4000-8000-000000000002',
        userId: meFixture.id,
        current: false,
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
        createdAt: iso(now - 9 * DAY),
        lastSeenAt: iso(now - 2 * DAY),
        expiresAt: iso(now + 28 * DAY),
      },
    ],
    currentSessionId: null,
    income: {
      [meFixture.id]: {
        mode: 'fixed',
        payday: 1,
        defaults: [{ currency: 'USD', amount: '350.00' }],
        updatedAt: iso(now - 9 * DAY),
      },
    },
    monthly: {
      [meFixture.id]: [
        {
          month: seedOverrideMonth(),
          amounts: [{ currency: 'USD', amount: '420.00', note: 'includes bonus' }],
        },
      ],
    },
    ...demoSpending(iso(now - 30 * DAY)),
    recurring: { [meFixture.id]: [] },
    alertSettings: { [meFixture.id]: defaultAlertSettings(iso(now - 30 * DAY)) },
    resetTokens: { [DEMO_RESET_TOKEN]: meFixture.id },
  };
}

/**
 * The demo's categories and this month's spending, as the Categories design shows them:
 * Food under its $100 budget, Transport over its $40 one, a little riel spending, and an
 * archived "Shopping" that still names last month's spending.
 */
function demoSpending(createdAt: string): Pick<MockDb, 'categories' | 'expenses'> {
  const cats = defaultCategories(createdAt);
  const [food, transport, , utilities, , other] = cats;
  food!.budget = { currency: 'USD', amount: '100.00' };
  transport!.budget = { currency: 'USD', amount: '40.00' };
  const shopping: StoredCategory = {
    ...cats[0]!,
    id: crypto.randomUUID(),
    name: 'Shopping',
    color: '#ec4899',
    budget: null,
    sortOrder: 7,
    archived: true,
    archivedAt: createdAt,
  };

  const month = currentMonth(meFixture.timezone);
  const firstDay = `${month}-01`;
  const today = localDate(meFixture.timezone);
  const lastMonthDay = `${addMonths(month, -1)}-15`;
  const item = (
    categoryId: string,
    name: string,
    amount: string,
    localDate = firstDay,
    currency: Currency = 'USD',
  ): StoredExpense => {
    // Noon in Phnom Penh (UTC+7) is 05:00 UTC.
    const spentAt = `${localDate}T05:00:00.000Z`;
    return {
      id: crypto.randomUUID(),
      name,
      currency,
      amount,
      spentAt,
      localDate,
      localTime: '12:00',
      paymentMethod: 'cash',
      note: null,
      categoryId,
      recurringId: null,
      createdAt: spentAt,
      updatedAt: spentAt,
    };
  };

  return {
    categories: { [meFixture.id]: [...cats, shopping] },
    expenses: {
      [meFixture.id]: [
        item(shopping.id, 'New shoes', '30.20', lastMonthDay),
        item(food!.id, 'Coffee and a croissant', '4.75', today),
        item(food!.id, 'Lunch with team', '14.50', today),
        item(food!.id, 'Groceries', '66.95'),
        item(food!.id, 'Num pang', '20000', firstDay, 'KHR'),
        item(transport!.id, 'Tuk-tuk to office', '12.00'),
        item(transport!.id, 'Fuel', '30.00'),
        item(utilities!.id, 'Phone bill', '35.00'),
        item(other!.id, 'Haircut', '19.00'),
      ],
    },
  };
}

function storage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

function load(): MockDb {
  const raw = storage()?.getItem(STORAGE_KEY);
  if (raw) {
    try {
      // Fill in parts added after this browser saved its copy.
      return { ...seed(), ...(JSON.parse(raw) as Partial<MockDb>) };
    } catch {
      /* fall through to a fresh seed */
    }
  }
  return seed();
}

let db: MockDb = load();

export function getDb(): MockDb {
  return db;
}

export function saveDb(): void {
  storage()?.setItem(STORAGE_KEY, JSON.stringify(db));
}

/** Back to the seed; tests call it after each test. */
export function resetDb(): void {
  db = seed();
  storage()?.removeItem(STORAGE_KEY);
}

/** Start a session for a user and make it this browser's. Returns the session id. */
export function startSession(userId: string, userAgent: string | null): string {
  const now = new Date();
  const session: StoredSession = {
    id: crypto.randomUUID(),
    userId,
    current: false,
    userAgent: userAgent?.slice(0, 200) ?? null,
    createdAt: now.toISOString(),
    lastSeenAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 30 * DAY).toISOString(),
  };
  db.sessions.unshift(session);
  db.currentSessionId = session.id;
  saveDb();
  return session.id;
}

/** Test helper: sign the demo user in, as if they had logged in. */
export function signInDemo(): void {
  startSession(
    meFixture.id,
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36',
  );
}

export function currentUser(): MockUser | undefined {
  const session = db.sessions.find((s) => s.id === db.currentSessionId);
  return session && db.users.find((u) => u.me.id === session.userId);
}
