// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { filenameFrom, proxyToUploads, type UploadsEnv } from '../../worker/uploadsProxy';

/**
 * The upload proxy is where the file service's token lives, so these tests are mostly about what
 * it refuses: without them the route is an open uploader running on somebody else's storage.
 */

const env: UploadsEnv = {
  UPLOADS_ORIGIN: 'https://uploads.example.com',
  UPLOADS_PREFIX: '/files/uploads',
  UPLOADS_AUTH_HEADER: 'Authorization',
  UPLOADS_AUTH_PREFIX: 'Bearer ',
  UPLOADS_TOKEN: 'secret-token',
  API_ORIGIN: 'https://api.example.com',
};

const png = () => new File([new Uint8Array([1, 2, 3])], 'photo.png', { type: 'image/png' });

function uploadRequest(file: File | string = png(), headers: HeadersInit = {}): Request {
  const body = new FormData();
  if (typeof file === 'string') body.append('file', file);
  else body.append('file', file, file.name);

  return new Request('https://app.example.com/uploads', {
    method: 'POST',
    headers: { 'X-Requested-With': 'salary-tracking', Cookie: 'st_session=abc', ...headers },
    body,
  });
}

/** A fetch that says the session is good and the upload worked. */
const happyFetch = () =>
  vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/v1/me')) return new Response('{"data":{}}', { status: 200 });
    return new Response('{"filename":"a1b2c3-photo.png"}', { status: 200 });
  });

const body = async (response: Response) =>
  (await response.json()) as { error?: { code: string; message: string }; data?: unknown };

describe('Worker /uploads proxy', () => {
  describe('configuration', () => {
    it('answers 503, not 500, when the token is not set', async () => {
      const response = await proxyToUploads(
        uploadRequest(),
        { ...env, UPLOADS_TOKEN: undefined },
        happyFetch(),
      );

      expect(response.status).toBe(503);
      expect((await body(response)).error?.message).toContain('UPLOADS_TOKEN');
    });
  });

  describe('uploading', () => {
    it('checks the session with the API before accepting a file', async () => {
      const fetchImpl = happyFetch();
      const response = await proxyToUploads(uploadRequest(), env, fetchImpl);

      expect(response.status).toBe(201);
      expect(await body(response)).toEqual({ data: { filename: 'a1b2c3-photo.png' } });

      // The session check came first, and carried the browser's cookie.
      const [meUrl, meInit] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
      expect(meUrl).toBe('https://api.example.com/api/v1/me');
      expect((meInit.headers as Record<string, string>).cookie).toBe('st_session=abc');

      // And the token went to the file service, never to the browser.
      const [uploadUrl, uploadInit] = fetchImpl.mock.calls[1] as unknown as [string, RequestInit];
      expect(uploadUrl).toBe('https://uploads.example.com/files/uploads');
      expect((uploadInit.headers as Headers).get('authorization')).toBe('Bearer secret-token');
    });

    it('refuses a request with no session, without touching the file service', async () => {
      const fetchImpl = vi.fn(async () => new Response('{}', { status: 401 }));
      const response = await proxyToUploads(uploadRequest(), env, fetchImpl);

      expect(response.status).toBe(401);
      expect((await body(response)).error?.code).toBe('SESSION_EXPIRED');
      // Only the session check ran: nothing was uploaded.
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    });

    it('refuses a request with no cookie at all, without asking the API', async () => {
      const fetchImpl = happyFetch();
      const request = new Request('https://app.example.com/uploads', {
        method: 'POST',
        headers: { 'X-Requested-With': 'salary-tracking' },
        body: new FormData(),
      });

      expect((await proxyToUploads(request, env, fetchImpl)).status).toBe(401);
      expect(fetchImpl).not.toHaveBeenCalled();
    });

    it('refuses a cross-site post that is missing the CSRF header', async () => {
      const fetchImpl = happyFetch();
      const request = new Request('https://app.example.com/uploads', {
        method: 'POST',
        headers: { Cookie: 'st_session=abc' },
        body: new FormData(),
      });

      const response = await proxyToUploads(request, env, fetchImpl);

      expect(response.status).toBe(403);
      expect((await body(response)).error?.code).toBe('CSRF_FAILED');
      expect(fetchImpl).not.toHaveBeenCalled();
    });

    it('refuses a file over 2 MB and a type that is not an image, before uploading', async () => {
      const big = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' });
      const svg = new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' });

      for (const file of [big, svg]) {
        const fetchImpl = happyFetch();
        const response = await proxyToUploads(uploadRequest(file), env, fetchImpl);

        expect(response.status, file.name).toBe(422);
        // The session check ran; the upload did not.
        expect(fetchImpl, file.name).toHaveBeenCalledTimes(1);
      }
    });

    it('does not pass the service’s 401 on as a 401, which would look like a lost session', async () => {
      const fetchImpl = vi.fn(async (input: RequestInfo | URL) =>
        String(input).includes('/api/v1/me')
          ? new Response('{"data":{}}', { status: 200 })
          : new Response('{"error":{"message":"Missing or wrong token"}}', { status: 401 }),
      );

      const response = await proxyToUploads(uploadRequest(), env, fetchImpl);

      // 502: our token is wrong, which is nothing the person at the browser can fix by logging in.
      expect(response.status).toBe(502);
      expect((await body(response)).error?.message).toContain('Missing or wrong token');
    });

    it('says so, with the body, when the service answers without a filename', async () => {
      const fetchImpl = vi.fn(async (input: RequestInfo | URL) =>
        String(input).includes('/api/v1/me')
          ? new Response('{"data":{}}', { status: 200 })
          : new Response('{"ok":true}', { status: 200 }),
      );

      const response = await proxyToUploads(uploadRequest(), env, fetchImpl);

      expect(response.status).toBe(502);
      expect((await body(response)).error?.message).toContain('{"ok":true}');
    });
  });

  describe('reading', () => {
    const get = (path: string, fetchImpl: typeof fetch) =>
      proxyToUploads(new Request(`https://app.example.com${path}`), env, fetchImpl);

    it('fetches the file with the token and streams it back, cached privately', async () => {
      const fetchImpl = vi.fn(
        async () =>
          new Response(new Uint8Array([137, 80, 78, 71]), {
            status: 200,
            headers: { 'Content-Type': 'image/png' },
          }),
      );

      const response = await get('/uploads/a1b2c3-photo.png', fetchImpl);

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('image/png');
      expect(response.headers.get('cache-control')).toBe('private, max-age=3600');
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');

      const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toBe('https://uploads.example.com/files/uploads/a1b2c3-photo.png');
      expect((init.headers as Headers).get('authorization')).toBe('Bearer secret-token');
    });

    it('refuses a name that is not a plain image filename, without a request', async () => {
      for (const path of [
        '/uploads/..%2F..%2Fetc%2Fpasswd',
        '/uploads/a..b.png',
        '/uploads/logo.svg',
        '/uploads/noextension',
        '/uploads/.hidden.png',
      ]) {
        const fetchImpl = vi.fn(async () => new Response(null, { status: 200 }));

        expect((await get(path, fetchImpl)).status, path).toBe(404);
        expect(fetchImpl, path).not.toHaveBeenCalled();
      }
    });

    it('answers 405 for anything that is not an upload or a read', async () => {
      const response = await proxyToUploads(
        new Request('https://app.example.com/uploads/x.png', { method: 'DELETE' }),
        env,
        happyFetch(),
      );

      expect(response.status).toBe(405);
    });
  });

  /**
   * The upload response shape is the one thing that could not be read off the service from the
   * outside, so this takes the shapes such services use -- and refuses anything that is not a
   * filename, which is what stops a URL from the service ending up stored as one.
   */
  describe('filenameFrom', () => {
    it('finds the name in the shapes a file service answers with', () => {
      expect(filenameFrom({ filename: 'a.png' })).toBe('a.png');
      expect(filenameFrom({ fileName: 'b.jpg' })).toBe('b.jpg');
      expect(filenameFrom({ data: { name: 'c.webp' } })).toBe('c.webp');
      expect(filenameFrom({ file: { path: '/files/uploads/d.gif' } })).toBe('d.gif');
      expect(filenameFrom({ url: 'https://uploads.example.com/files/uploads/e.avif?v=2' })).toBe(
        'e.avif',
      );
    });

    it('answers null when there is no filename in it', () => {
      expect(filenameFrom({ ok: true })).toBeNull();
      expect(filenameFrom({ filename: 'script.svg' })).toBeNull();
      expect(filenameFrom({ filename: '' })).toBeNull();
      expect(filenameFrom(null)).toBeNull();
      expect(filenameFrom('a.png')).toBeNull();
    });

    it('does not loop on a response that points at itself', () => {
      const payload: Record<string, unknown> = {};
      payload.self = payload;

      expect(filenameFrom(payload)).toBeNull();
    });
  });
});
