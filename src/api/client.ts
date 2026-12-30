import axios, { isAxiosError } from 'axios';
import { toApiError } from './errors';

/**
 * The only HTTP client in the UI. The session is an HttpOnly cookie that the browser sends by
 * itself: no token is read, stored or put in a header here (PLAN.md §4, docs/api/auth.md §1).
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api/v1',
  withCredentials: true,
  headers: { Accept: 'application/json' },
});

const UNSAFE_METHODS = new Set(['post', 'put', 'patch', 'delete']);

/** The API's CSRF check: every request that changes data carries this header. */
export const CSRF_HEADER = { name: 'X-Requested-With', value: 'salary-tracking' } as const;

api.interceptors.request.use((config) => {
  if (UNSAFE_METHODS.has((config.method ?? 'get').toLowerCase())) {
    config.headers.set(CSRF_HEADER.name, CSRF_HEADER.value);
  }
  return config;
});

type SessionExpiredHandler = () => void;
let onSessionExpired: SessionExpiredHandler = () => {};

/** App.tsx registers what to do when the session ends: clear the cache, go to Log in. */
export function setSessionExpiredHandler(handler: SessionExpiredHandler): void {
  onSessionExpired = handler;
}

/**
 * Ends the session from a request that did not go through axios -- the icon upload uses fetch, and
 * a dead session there has to send the person to Log in like anywhere else.
 */
export function reportSessionExpired(): void {
  onSessionExpired();
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    // A file request (responseType blob) gets its error body as a Blob: read the JSON in it.
    if (isAxiosError(error) && error.response?.data instanceof Blob) {
      try {
        error.response.data = JSON.parse(await error.response.data.text()) as unknown;
      } catch {
        // Not JSON: the generic error below is all there is.
      }
    }
    const apiError = toApiError(error);
    // Only SESSION_EXPIRED ends the session. A 401 INVALID_CREDENTIALS (wrong password on Log in)
    // must stay on the form.
    if (apiError.status === 401 && apiError.code === 'SESSION_EXPIRED') onSessionExpired();
    return Promise.reject(apiError);
  },
);
