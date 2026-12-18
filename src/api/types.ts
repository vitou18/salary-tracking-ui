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
