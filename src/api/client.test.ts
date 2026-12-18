import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { server } from '@/mocks/node';
import { API, sessionExpired } from '@/mocks/handlers';
import { api, setSessionExpiredHandler } from './client';
import { ApiError } from './errors';

// jsdom has no origin for relative URLs: point the client at a fake host for tests.
api.defaults.baseURL = 'http://ui.test/api/v1';

describe('api client', () => {
  afterEach(() => setSessionExpiredHandler(() => {}));

  it('sends the CSRF header on requests that change data, not on reads', async () => {
    const seen: Record<string, string | null> = {};
    server.use(
      http.all(`${API}/probe`, ({ request }) => {
        seen[request.method] = request.headers.get('x-requested-with');
        return HttpResponse.json({ data: null });
      }),
    );
    await api.get('/probe');
    await api.post('/probe', {});
    await api.patch('/probe', {});
    await api.delete('/probe');
    expect(seen).toEqual({
      GET: null,
      POST: 'salary-tracking',
      PATCH: 'salary-tracking',
      DELETE: 'salary-tracking',
    });
  });

  it('turns the error body into an ApiError and ends the session on SESSION_EXPIRED', async () => {
    const onExpired = vi.fn();
    setSessionExpiredHandler(onExpired);
    server.use(http.get(`${API}/me`, sessionExpired));

    const err = await api.get('/me').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 401, code: 'SESSION_EXPIRED' });
    expect(onExpired).toHaveBeenCalledOnce();
  });

  it('keeps the session on a wrong password (401 INVALID_CREDENTIALS)', async () => {
    const onExpired = vi.fn();
    setSessionExpiredHandler(onExpired);
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json(
          { error: { code: 'INVALID_CREDENTIALS', message: 'Wrong email or password.' } },
          { status: 401, headers: { 'X-Request-Id': 'req-1' } },
        ),
      ),
    );

    const err = await api.post('/auth/login', {}).catch((e: unknown) => e);
    expect(err).toMatchObject({ code: 'INVALID_CREDENTIALS', requestId: 'req-1' });
    expect(onExpired).not.toHaveBeenCalled();
  });
});
