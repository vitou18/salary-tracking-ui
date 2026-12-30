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
  /**
   * The profile picture as a bare filename, or null (docs/api/profile.md §2). The API returns
   * no URL for it -- it does not know where the files live. Use `uploadedSrc()` from
   * @/lib/uploads, which points at this app's own /uploads proxy (worker/uploadsProxy.ts).
   */
  avatar: string | null;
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

/** docs/api/categories.md §2. */
export interface Category {
  id: string;
  name: string;
  /** One of the twelve palette colours (§3), lower case. */
  color: string;
  /**
   * The uploaded icon as a bare filename, or null (§4). Null for the six defaults and for any
   * category nobody has set one on; the colour swatch is the fallback.
   *
   * The API returns no URL for it, by design. Use `uploadedSrc()` from @/lib/uploads, which
   * points at this app's own /uploads proxy (worker/uploadsProxy.ts).
   */
  icon: string | null;
  /** Monthly, in its own currency; null = no budget (§6). */
  budget: Money | null;
  sortOrder: number;
  archived: boolean;
  archivedAt: string | null;
  expenseCount: number;
  recurringCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryBody {
  name: string;
  color: string;
  /** A filename from the upload service, or omitted for no icon. */
  icon?: string | null;
  budget?: Money | null;
  sortOrder?: number;
}

/** A field left out is unchanged; `budget: null` clears it; `archived: false` restores. */
export type CategoryPatch = Partial<Pick<Category, 'name' | 'color' | 'sortOrder'>> & {
  budget?: Money | null;
  /** `null` removes the icon and leaves the colour swatch; left out, it is unchanged. */
  icon?: string | null;
  archived?: false;
};

/** The whole order, top first (§2, PUT /categories/order). */
export interface CategoryOrderBody {
  ids: string[];
}

/** What POST /uploads answers, via this app's own Worker (worker/uploadsProxy.ts). */
export interface UploadedFile {
  filename: string;
}

/** DELETE answers which of the two happened (§1). */
export type CategoryDeleteResult =
  { outcome: 'deleted'; category: null } | { outcome: 'archived'; category: Category };

/** docs/api/reports.md §5 (CSV `payment_method`). */
export type PaymentMethod = 'cash' | 'card' | 'bank' | 'other';
export const PAYMENT_METHODS: readonly PaymentMethod[] = ['cash', 'card', 'bank', 'other'];

/** docs/api/expenses.md §3: one expense, one currency. */
export interface Expense {
  id: string;
  name: string;
  currency: Currency;
  amount: Amount;
  spentAt: string;
  localDate: string;
  localTime: string;
  paymentMethod: PaymentMethod;
  note: string | null;
  category: Pick<Category, 'id' | 'name' | 'color' | 'archived'>;
  recurringId: string | null;
  createdAt: string;
  updatedAt: string;
}

/** POST /expenses: only categoryId, name, currency and amount are required. */
export interface ExpenseBody {
  categoryId: string;
  name: string;
  currency: Currency;
  amount: Amount;
  /** An instant with an offset; left out, it is now. */
  spentAt?: string;
  paymentMethod?: PaymentMethod;
  note?: string | null;
}

/** PATCH /expenses/{id}: a field left out is unchanged; currency and amount go together. */
export type ExpensePatch = Partial<Omit<ExpenseBody, 'currency' | 'amount'>> &
  ({ currency: Currency; amount: Amount } | { currency?: never; amount?: never });

/** docs/api/expenses.md §4: a monthly repeat is a rule, not spending. */
export interface RecurringExpense {
  id: string;
  name: string;
  currency: Currency;
  amount: Amount;
  /** 1–28, so every repeat lands in every month. */
  dayOfMonth: number;
  paymentMethod: PaymentMethod;
  active: boolean;
  lastRunMonth: string | null;
  nextRunOn: string | null;
  category: Pick<Category, 'id' | 'name' | 'color' | 'archived'>;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringExpenseBody {
  categoryId: string;
  name: string;
  currency: Currency;
  amount: Amount;
  dayOfMonth: number;
  paymentMethod?: PaymentMethod;
  active?: boolean;
}

/** docs/api/dashboard.md §7: one category's spending in one currency block. */
export interface CategorySpend {
  categoryId: string;
  name: string;
  color: string;
  amount: Amount;
  count: number;
  /** The budget in this block's currency, or null (a budget in the other currency reads null). */
  budget: Amount | null;
  overBudget: boolean;
}

export interface DashboardCurrency {
  currency: Currency;
  income: Amount | null;
  spent: Amount;
  remaining: Amount | null;
  spentToday: Amount;
  dailyLimit: Amount | null;
  safePerDay: Amount | null;
  expenseCount: number;
  byCategory: CategorySpend[];
}

export interface DashboardAlert {
  code: string;
  currency: Currency;
  limit: Amount;
  actual: Amount;
  categoryId: string | null;
  categoryName: string | null;
  thresholdPct: number | null;
}

/** GET /dashboard?month=: the whole home screen from one instant (§1). */
export interface Dashboard {
  month: string;
  today: string;
  isCurrentMonth: boolean;
  daysInMonth: number;
  daysRemaining: number;
  currencies: DashboardCurrency[];
  todayItems: Expense[];
  recent: Expense[];
  alerts: DashboardAlert[];
}

/** docs/api/alerts.md §3: the rules behind the dashboard's alerts. */
export interface AlertSettings {
  dailyLimitMode: 'auto' | 'custom';
  /** Only the currencies that have a custom figure. */
  dailyLimitCustom: Money[];
  notifyDailyOver: boolean;
  notifyCategoryOver: boolean;
  monthlyThresholdPct: 50 | 80 | 90 | 100;
  updatedAt: string;
}

/** docs/api/reports.md §2: one day of the month, empty days included. */
export interface DaySpend {
  date: string;
  amount: Amount;
  count: number;
  overLimit: boolean;
}

/** One category this month beside last month (reports.md §2). */
export interface CategoryChange {
  categoryId: string;
  name: string;
  color: string;
  amount: Amount;
  count: number;
  previousAmount: Amount;
  change: Amount;
  /** Whole per cent; null when last month was zero ("new"). */
  changePct: number | null;
  budget: Amount | null;
  overBudget: boolean;
}

export interface MonthlyReportCurrency {
  currency: Currency;
  income: Amount | null;
  spent: Amount;
  previousSpent: Amount;
  dailyLimit: Amount | null;
  expenseCount: number;
  byDay: DaySpend[];
  byCategory: CategoryChange[];
}

/** GET /reports/monthly?month=: how did this month go. */
export interface MonthlyReport {
  month: string;
  previousMonth: string;
  daysInMonth: number;
  currencies: MonthlyReportCurrency[];
}

export interface HistoryMonth {
  month: string;
  income: Amount | null;
  spent: Amount;
  /** income − spent; null when there is no income. */
  remaining: Amount | null;
  expenseCount: number;
}

/** GET /reports/history: one entry per month in `months`, in that order (reports.md §4). */
export interface ReportHistory {
  months: string[];
  currencies: { currency: Currency; months: HistoryMonth[] }[];
}

/** The filters GET /expenses and GET /reports/export share (reports.md §5). */
export interface ExpenseFilters {
  month?: string;
  categoryId?: string;
  currency?: Currency;
  q?: string;
}

/** PUT /alert-settings: the whole setting (alerts.md §4). */
export type AlertSettingsBody = Omit<AlertSettings, 'updatedAt'>;

/** The four warning points the API accepts (alerts.md §4). */
export const THRESHOLD_PCTS = [50, 80, 90, 100] as const;

/** GET /alerts/current: the same list the dashboard carries (alerts.md §5). */
export interface CurrentAlerts {
  month: string;
  today: string;
  isCurrentMonth: boolean;
  alerts: DashboardAlert[];
}
