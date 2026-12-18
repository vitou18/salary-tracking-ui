// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { proxyToApi } from '../../functions/api/[[path]]';

describe('Pages Function /api proxy', () => {
  it('forwards method, path, query, headers and body to API_ORIGIN', async () => {
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 201 }));
    const request = new Request('https://feat-x.salary-tracking-ui.pages.dev/api/v1/expenses?a=1', {
      method: 'POST',
      headers: { 'X-Requested-With': 'salary-tracking', Cookie: 'st_session=abc' },
      body: '{"amount":"1.00"}',
    });

    const res = await proxyToApi(request, 'https://staging-api.example.com', fetchImpl);

    expect(res.status).toBe(201);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://staging-api.example.com/api/v1/expenses?a=1');
    const headers = init.headers as Headers;
    expect(init.method).toBe('POST');
    expect(headers.get('x-requested-with')).toBe('salary-tracking');
    expect(headers.get('cookie')).toBe('st_session=abc');
    expect(headers.get('x-forwarded-host')).toBe('feat-x.salary-tracking-ui.pages.dev');
    expect(await new Response(init.body).text()).toBe('{"amount":"1.00"}');
  });

  it('passes Set-Cookie back untouched', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(null, {
          status: 204,
          headers: { 'Set-Cookie': 'st_session=new; HttpOnly; Secure; SameSite=Strict; Path=/' },
        }),
    );
    const res = await proxyToApi(
      new Request('https://x.pages.dev/api/v1/auth/login', { method: 'POST', body: '{}' }),
      'https://staging-api.example.com',
      fetchImpl,
    );
    expect(res.headers.get('set-cookie')).toContain('st_session=new');
  });

  it('answers 503 in the API error shape when API_ORIGIN is missing', async () => {
    const res = await proxyToApi(new Request('https://x.pages.dev/api/v1/me'), undefined);
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: { code: 'SERVICE_UNAVAILABLE' } });
  });
});
