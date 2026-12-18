import type { IncomeSettings, Me, MonthlyIncome, Session } from '@/api/types';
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
  /** reset token → user id */
  resetTokens: Record<string, string>;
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
    resetTokens: { [DEMO_RESET_TOKEN]: meFixture.id },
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
