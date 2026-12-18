// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../../worker/index';

const assets = { fetch: vi.fn(async () => new Response('<!doctype html>', { status: 200 })) };
const env = { ASSETS: assets as unknown as Fetcher, API_ORIGIN: 'https://api.example.test' };
const call = (url: string) => worker.fetch(new Request(url), env) as Promise<Response>;

afterEach(() => vi.restoreAllMocks());

describe('Worker routing', () => {
  it('forwards /api/* to API_ORIGIN', async () => {
    const upstream = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response('{}', { status: 401 }));
    const res = await call('https://app.example.test/api/v1/me?x=1');
    expect(res.status).toBe(401);
    expect(String(upstream.mock.calls[0]![0])).toBe('https://api.example.test/api/v1/me?x=1');
    expect(assets.fetch).not.toHaveBeenCalled();
  });

  it('serves every other path from the built app', async () => {
    const res = await call('https://app.example.test/settings/alerts');
    expect(res.status).toBe(200);
    expect(assets.fetch).toHaveBeenCalledTimes(1);
  });

  it('does not treat /apiary as the API', async () => {
    assets.fetch.mockClear();
    await call('https://app.example.test/apiary');
    expect(assets.fetch).toHaveBeenCalledTimes(1);
  });
});
