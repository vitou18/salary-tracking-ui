import { http, HttpResponse } from 'msw';
import type { ApiErrorBody, Envelope, Me } from '@/api/types';
import { meFixture } from './fixtures';

/**
 * Mock API, from the docs pack in docs/api/. Each module adds its handlers when its slice is
 * built. Matches any origin so it works in the browser and in Vitest alike.
 */
export const API = '*/api/v1';

export const sessionExpired = () =>
  HttpResponse.json<ApiErrorBody>(
    { error: { code: 'SESSION_EXPIRED', message: 'Your session has ended. Log in again.' } },
    { status: 401 },
  );

export const handlers = [
  http.get(`${API}/me`, () => HttpResponse.json<Envelope<Me>>({ data: meFixture })),
];
