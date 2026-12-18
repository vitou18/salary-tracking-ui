import { HttpResponse, type DefaultBodyType, type StrictRequest } from 'msw';
import type { ApiErrorBody } from '@/api/types';
import { currentUser, type MockUser } from './db';

/**
 * What every mock handler shares: the base URL, the API's error shapes, the CSRF check and the
 * signed-in user. `*` matches any origin, so the same handlers serve the browser and Vitest.
 */
export const API = '*/api/v1';

export type Details = { field: string; issue: string }[];

export const apiError = (
  status: number,
  code: string,
  message: string,
  details?: Details,
): Response =>
  HttpResponse.json<ApiErrorBody>(
    { error: { code, message, ...(details ? { details } : {}) } },
    { status, headers: { 'X-Request-Id': `mock-${crypto.randomUUID().slice(0, 8)}` } },
  );

export const sessionExpired = () =>
  apiError(401, 'SESSION_EXPIRED', 'Your session has ended. Log in again.');

export const invalid = (details: Details) =>
  apiError(422, 'VALIDATION_ERROR', 'One or more values are not valid.', details);

/** The API's CSRF check (docs/api/auth.md §1). Catches a missing header in the UI's client. */
export function csrfFailed(request: StrictRequest<DefaultBodyType>) {
  return request.headers.get('x-requested-with') !== 'salary-tracking'
    ? apiError(403, 'CSRF_FAILED', 'The X-Requested-With header is missing.')
    : null;
}

/** The service worker cannot see User-Agent; the page can. */
export const userAgentOf = (request: StrictRequest<DefaultBodyType>) =>
  request.headers.get('user-agent') ??
  (typeof navigator !== 'undefined' ? navigator.userAgent : null);

/** Run `handler` with the signed-in user, or answer 401 like the API. */
export function withUser<R>(fn: (user: MockUser) => R) {
  const user = currentUser();
  return user ? fn(user) : sessionExpired();
}
