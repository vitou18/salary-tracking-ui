/**
 * Request and response types, written from the API docs pack (docs/api/*.md).
 * Temporary: once the API publishes openapi.json, `pnpm gen:api` writes src/api/schema.d.ts
 * and these become aliases of the generated types (PLAN.md, decisions 2026-12-18).
 * Each module adds its own types here when its slice is built.
 */

/** Every success body is wrapped: `{ "data": … }`. */
export interface Envelope<T> {
  data: T;
}

/** docs/api/auth.md §4: every error has this shape. */
export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: { field: string; issue: string }[];
  };
}

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'INVALID_CREDENTIALS'
  | 'SESSION_EXPIRED'
  | 'CSRF_FAILED'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'SERVICE_UNAVAILABLE'
  // Codes added by later modules arrive as plain strings until they are listed here.
  | (string & {});

export type Currency = 'USD' | 'KHR';
export type Language = 'en' | 'km';

/** docs/api/profile.md §1: `GET /me`, also returned by register and login. */
export interface Me {
  id: string;
  email: string;
  fullName: string;
  defaultCurrency: Currency;
  language: Language;
  timezone: string;
  darkMode: boolean;
  createdAt: string;
}

/** Lists come with paging info (docs/api/auth.md §2, GET /auth/sessions). */
export interface Paged<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number };
}

/** A money amount as the API writes it: USD "12.50", KHR "50000". Never a number. */
export type Amount = string;

export interface Money {
  currency: Currency;
  amount: Amount;
}

/* ---- Auth (docs/api/auth.md) ---- */

export interface RegisterBody {
  email: string;
  password: string;
  fullName: string;
  defaultCurrency?: Currency;
  language?: Language;
  timezone?: string;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface Session {
  id: string;
  current: boolean;
  /** Untrusted text from the client; render as text only. May be null. */
  userAgent: string | null;
  createdAt: string;
  /** Accurate to the hour. */
  lastSeenAt: string;
  expiresAt: string;
}

/* ---- Income (docs/api/income.md) ---- */

export interface IncomeSettings {
  mode: 'fixed' | 'monthly';
  /** 1–28 */
  payday: number;
  defaults: Money[];
  updatedAt: string;
}

export type IncomeSettingsBody = Pick<IncomeSettings, 'mode' | 'payday' | 'defaults'>;

export interface MonthAmount extends Money {
  note?: string | null;
}

/** GET /monthly-incomes: only months with an override appear. */
export interface MonthlyIncome {
  month: string;
  amounts: MonthAmount[];
}

/** GET /income/{month}: the rule applied by the API (override, else default). */
export interface IncomeForMonth {
  month: string;
  amounts: (Money & { source: 'override' | 'default' })[];
}
