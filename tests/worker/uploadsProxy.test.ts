// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { SANDBOX, filenameFrom, proxyToUploads, type UploadsEnv } from '../../worker/uploadsProxy';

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
    // What the service answers a PUT with: the path it stored, its sha and its public URL.
    const path = new URL(url).pathname.replace(/^\/files\//, '');
    return Response.json(
      { path, sha: 'a'.repeat(40), url: `https://raw.example.com/${path}` },
      { status: 201 },
    );
  });

/** The name the proxy gives an upload: a timestamp, a random part, and the type's extension. */
const GENERATED = /^\d+-[0-9a-f]{8}\.png$/;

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
      const { data } = (await body(response)) as { data: { filename: string } };
      expect(data.filename).toMatch(GENERATED);

      // The session check came first, and carried the browser's cookie.
      const [meUrl, meInit] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
      expect(meUrl).toBe('https://api.example.com/api/v1/me');
      expect((meInit.headers as Record<string, string>).cookie).toBe('st_session=abc');

      // The file went up as a PUT of its raw bytes, to a path named here, with the token, which
      // went to the file service and never to the browser.
      const [uploadUrl, uploadInit] = fetchImpl.mock.calls[1] as unknown as [string, RequestInit];
      expect(uploadUrl).toBe(`https://uploads.example.com/files/uploads/${data.filename}`);
      expect(uploadInit.method).toBe('PUT');
      expect(new Uint8Array(uploadInit.body as ArrayBuffer)).toEqual(new Uint8Array([1, 2, 3]));
      const headers = uploadInit.headers as Headers;
      expect(headers.get('authorization')).toBe('Bearer secret-token');
      expect(headers.get('content-type')).toBe('image/png');
    });

    it('takes an SVG, stored as .svg and sent up as image/svg+xml', async () => {
      const svg = new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], 'logo.svg', {
        type: 'image/svg+xml',
      });
      const fetchImpl = happyFetch();
      const response = await proxyToUploads(uploadRequest(svg), env, fetchImpl);

      expect(response.status).toBe(201);
      const { data } = (await body(response)) as { data: { filename: string } };
      expect(data.filename).toMatch(/^\d+-[0-9a-f]{8}\.svg$/);
      const [, uploadInit] = fetchImpl.mock.calls[1] as unknown as [string, RequestInit];
      expect((uploadInit.headers as Headers).get('content-type')).toBe('image/svg+xml');
    });

    it('gives every upload its own name, whatever the file was called', async () => {
      const first = await proxyToUploads(uploadRequest(), env, happyFetch());
      const second = await proxyToUploads(uploadRequest(), env, happyFetch());

      const names = await Promise.all(
        [first, second].map(async (r) => ((await body(r)).data as { filename: string }).filename),
      );
      expect(names[0]).not.toBe(names[1]);
      expect(names[0]).not.toContain('photo');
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
      const page = new File(['<html/>'], 'page.html', { type: 'text/html' });

      for (const file of [big, page]) {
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

    const PUBLIC = 'https://raw.example.com/uploads/a1b2c3-photo.png';

    /** The service answers with the file's details; its public URL answers with the bytes. */
    const readFetch = () =>
      vi.fn(async (input: RequestInfo | URL) =>
        String(input) === PUBLIC
          ? new Response(new Uint8Array([137, 80, 78, 71]), {
              status: 200,
              // Hosts of raw files often say something other than the image's type.
              headers: { 'Content-Type': 'application/octet-stream' },
            })
          : Response.json({
              items: [{ type: 'file', path: 'uploads/a1b2c3-photo.png', sha: 'a', url: PUBLIC }],
            }),
      );

    it('looks the file up with the token, then streams its public bytes back, cached privately', async () => {
      const fetchImpl = readFetch();

      const response = await get('/uploads/a1b2c3-photo.png', fetchImpl);

      expect(response.status).toBe(200);
      expect(new Uint8Array(await response.arrayBuffer())).toEqual(
        new Uint8Array([137, 80, 78, 71]),
      );
      expect(response.headers.get('content-type')).toBe('image/png');
      expect(response.headers.get('cache-control')).toBe('private, max-age=3600');
      expect(response.headers.get('x-content-type-options')).toBe('nosniff');
      expect(response.headers.get('content-security-policy')).toBe(SANDBOX);

      const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toBe('https://uploads.example.com/files/uploads/a1b2c3-photo.png');
      expect((init.headers as Headers).get('authorization')).toBe('Bearer secret-token');

      // The public URL is fetched without the token.
      const [publicUrl, publicInit] = fetchImpl.mock.calls[1] as unknown as [string, RequestInit?];
      expect(publicUrl).toBe(PUBLIC);
      expect(publicInit).toBeUndefined();
    });

    it('serves an SVG as image/svg+xml in a sandbox, so its script cannot run in this origin', async () => {
      const SVG_URL = 'https://raw.example.com/uploads/a1b2c3-logo.svg';
      const fetchImpl = vi.fn(async (input: RequestInfo | URL) =>
        String(input) === SVG_URL
          ? new Response('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')
          : Response.json({ items: [{ type: 'file', url: SVG_URL }] }),
      );

      const response = await get('/uploads/a1b2c3-logo.svg', fetchImpl);

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('image/svg+xml');
      const csp = response.headers.get('content-security-policy') ?? '';
      expect(csp).toContain("default-src 'none'");
      expect(csp).toMatch(/(^|; )sandbox($|;)/);
    });

    it('answers 404 when the service has no such file', async () => {
      const fetchImpl = vi.fn(async () =>
        Response.json({ error: { code: 'not_found' } }, { status: 404 }),
      );

      const response = await get('/uploads/a1b2c3-photo.png', fetchImpl);

      expect(response.status).toBe(404);
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    });

    it('answers 502 when the name is a folder or the details have no URL', async () => {
      for (const items of [[{ type: 'folder', path: 'uploads/x.png' }], [], [{ type: 'file' }]]) {
        const fetchImpl = vi.fn(async () => Response.json({ items }));

        expect((await get('/uploads/a1b2c3-photo.png', fetchImpl)).status).toBe(502);
        expect(fetchImpl).toHaveBeenCalledTimes(1);
      }
    });

    it('refuses a name that is not a plain image filename, without a request', async () => {
      for (const path of [
        '/uploads/..%2F..%2Fetc%2Fpasswd',
        '/uploads/a..b.png',
        '/uploads/page.html',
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
      expect(filenameFrom({ filename: 'script.html' })).toBeNull();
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
