/**
 * Forwards /uploads/* to the file service, adding the token. Used by worker/index.ts.
 *
 * **Why the token lives here and not in the app.** The file service wants a token for reads as
 * well as writes: an unauthenticated GET of a file answers 401, exactly like an upload does. Put
 * that token in the React bundle and two things follow -- anyone can read it out of devtools and
 * upload with it, and every icon needs a fetch plus a blob URL because `<img src>` cannot carry a
 * header. Proxying here fixes both: the token is a Worker secret, and the browser asks its own
 * origin for `/uploads/food.png`, which a plain `<img>` can do.
 *
 * The salary-tracking API is deliberately not involved. It stores the filename and nothing else
 * (docs/api/categories.md §4); the upload itself is the UI's business, and this is the UI.
 */

export interface UploadsEnv {
  /** The file service. wrangler.toml [vars]. */
  UPLOADS_ORIGIN?: string;
  /** Path the files sit under on that service, no trailing slash. wrangler.toml [vars]. */
  UPLOADS_PREFIX?: string;
  /**
   * How the token is sent. The service answers the same "Missing or wrong token" to every scheme,
   * so there is no way to discover this from outside -- these are vars, not code, so getting it
   * wrong is a wrangler.toml edit rather than a deploy of new JavaScript.
   */
  UPLOADS_AUTH_HEADER?: string;
  UPLOADS_AUTH_PREFIX?: string;
  /** `wrangler secret put UPLOADS_TOKEN`. Never a [vars] entry. */
  UPLOADS_TOKEN?: string;
  /** Where the session is checked before an upload is accepted. */
  API_ORIGIN?: string;
}

/**
 * The same rule the API applies to `categories.icon`, so a name this proxy accepts is a name the
 * API will store. No slash and no `..`, which is also what keeps a request inside the prefix.
 *
 * `svg` is allowed. An SVG is a document that can carry script, and these files are served from
 * this app's own origin, so every file is sent with SANDBOX below: opened on its own, a crafted
 * SVG then runs in no origin at all, and inside `<img>` a browser never runs its script anyway.
 */
const FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,122}\.(png|jpe?g|webp|avif|gif|svg)$/i;

/**
 * Sent with every file read. `sandbox` gives the document an opaque origin, so script in an SVG
 * opened directly cannot read this app's cookies or call its API; `default-src 'none'` stops
 * it loading anything. Inline styles stay, because SVG icons use them for their colours.
 */
export const SANDBOX = "default-src 'none'; style-src 'unsafe-inline'; sandbox";

/** Matched to FILENAME: this proxy names each file, with the extension of its type. */
const EXTENSIONS: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
};
const CONTENT_TYPES = new Set(Object.keys(EXTENSIONS));
const TYPES: Record<string, string> = {
  ...Object.fromEntries(Object.entries(EXTENSIONS).map(([type, ext]) => [ext, type])),
  jpeg: 'image/jpeg',
};

/** The type a stored file is served as, from its own name rather than from where it is stored. */
const typeOf = (name: string): string =>
  TYPES[name.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream';

/** Generous for an icon, small enough that a mistake is cheap. */
export const MAX_ICON_BYTES = 2 * 1024 * 1024;

/** The API's error shape, so the app's one axios error handler covers these too. */
const problem = (status: number, code: string, message: string): Response =>
  Response.json({ error: { code, message } }, { status });

const unconfigured = (missing: string) =>
  problem(503, 'SERVICE_UNAVAILABLE', `${missing} is not set for this environment.`);

function authHeaders(env: UploadsEnv): Headers {
  const headers = new Headers();
  headers.set(
    env.UPLOADS_AUTH_HEADER || 'Authorization',
    `${env.UPLOADS_AUTH_PREFIX ?? 'Bearer '}${env.UPLOADS_TOKEN ?? ''}`,
  );
  return headers;
}

const fileUrl = (env: UploadsEnv, name: string) =>
  `${env.UPLOADS_ORIGIN}${env.UPLOADS_PREFIX ?? '/files/uploads'}/${encodeURIComponent(name)}`;

/**
 * The filename out of whatever the service answers an upload with.
 *
 * The upload contract is the one thing here that could not be read off the service from outside,
 * so this covers the shapes such services use and otherwise fails loudly **with the body in the
 * message** -- the first real upload then tells you the shape instead of hiding it as a generic
 * 502. If it comes back wrong, narrow this to the single real field and delete the rest.
 */
export function filenameFrom(payload: unknown): string | null {
  const seen = new Set<unknown>();

  const walk = (value: unknown, depth: number): string | null => {
    if (depth > 3 || value === null || typeof value !== 'object' || seen.has(value)) return null;
    seen.add(value);
    const record = value as Record<string, unknown>;

    for (const key of ['filename', 'fileName', 'name', 'file', 'path', 'url', 'location']) {
      const candidate = record[key];
      if (typeof candidate !== 'string' || candidate === '') continue;
      // A URL or a path: the last segment is the name. Query and fragment are not part of it.
      const last = candidate.split(/[?#]/)[0]?.split('/').pop() ?? '';
      if (FILENAME.test(last)) return last;
    }

    for (const nested of Object.values(record)) {
      const found = walk(nested, depth + 1);
      if (found) return found;
    }
    return null;
  };

  return walk(payload, 0);
}

/** 200 only when the cookie on this request is a live session. */
async function hasSession(
  request: Request,
  apiOrigin: string,
  fetchImpl: typeof fetch,
): Promise<boolean> {
  const cookie = request.headers.get('cookie');
  if (!cookie) return false;

  try {
    const response = await fetchImpl(new URL('/api/v1/me', apiOrigin).toString(), {
      headers: { cookie, accept: 'application/json' },
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function upload(
  request: Request,
  env: UploadsEnv,
  fetchImpl: typeof fetch,
): Promise<Response> {
  if (!env.API_ORIGIN) return unconfigured('API_ORIGIN');

  // The same header the API's CSRF check wants, so a cross-site form post cannot reach this.
  if (request.headers.get('x-requested-with') !== 'salary-tracking') {
    return problem(403, 'CSRF_FAILED', 'This request must send the x-requested-with header.');
  }

  // Checked properly, not by the presence of a cookie: anyone can send a cookie, and without
  // this the route is an open uploader running on somebody else's storage and bandwidth.
  if (!(await hasSession(request, env.API_ORIGIN, fetchImpl))) {
    return problem(401, 'SESSION_EXPIRED', 'Your session has ended. Log in again.');
  }

  let file: unknown;
  try {
    file = (await request.formData()).get('file');
  } catch {
    return problem(400, 'BAD_REQUEST', 'Send the image as multipart form data in a "file" field.');
  }

  if (!(file instanceof File)) {
    return problem(422, 'VALIDATION_ERROR', 'Send the image in a "file" field.');
  }
  if (file.size > MAX_ICON_BYTES) {
    return problem(422, 'VALIDATION_ERROR', 'That image is larger than 2 MB.');
  }
  // Rebuilt rather than streamed through, so the size and type are enforced here and not only in
  // the browser, where a person can skip them.
  if (!CONTENT_TYPES.has(file.type)) {
    return problem(422, 'VALIDATION_ERROR', 'Use a PNG, JPEG, WebP, AVIF, GIF or SVG image.');
  }

  // The service stores whatever path it is given and refuses to overwrite one, so the name is
  // made here: unique, and inside FILENAME, whatever the person's own file was called.
  const name = `${String(Date.now())}-${crypto.randomUUID().slice(0, 8)}.${EXTENSIONS[file.type] ?? 'png'}`;
  const headers = authHeaders(env);
  headers.set('content-type', file.type);
  headers.set('x-commit-message', `Upload salary-tracking icon ${name}`);

  // PUT with the raw bytes as the body: the service takes no form data.
  const response = await fetchImpl(fileUrl(env, name), {
    method: 'PUT',
    headers,
    body: await file.arrayBuffer(),
  });

  const text = await response.text();
  if (!response.ok) {
    // The service's own words, not ours: it knows why it refused the file.
    return problem(
      response.status === 401 || response.status === 403 ? 502 : response.status,
      'UPLOAD_FAILED',
      `The upload service answered ${String(response.status)}: ${text.slice(0, 300)}`,
    );
  }

  let filename: string | null;
  try {
    filename = filenameFrom(JSON.parse(text));
  } catch {
    // Not JSON. Some services answer with the bare filename.
    filename = FILENAME.test(text.trim()) ? text.trim() : null;
  }

  if (!filename) {
    return problem(
      502,
      'UPLOAD_FAILED',
      `The upload service did not answer with a filename: ${text.slice(0, 300)}`,
    );
  }

  // Wrapped like every other success body in this app, so the client unwraps `.data` as usual.
  return Response.json({ data: { filename } }, { status: 201 });
}

async function read(name: string, env: UploadsEnv, fetchImpl: typeof fetch): Promise<Response> {
  if (!FILENAME.test(name) || name.includes('..')) {
    return problem(404, 'NOT_FOUND', 'No such file.');
  }

  // The service answers a GET with the file's details, not its bytes: { items: [{ url, ... }] }.
  const lookup = await fetchImpl(fileUrl(env, name), { headers: authHeaders(env) });

  if (!lookup.ok) {
    // 401 here means *our* token is wrong, which is not the browser's problem to solve: it would
    // be read as "log in again" and send the user round a loop they cannot fix.
    const status = lookup.status === 401 || lookup.status === 403 ? 502 : lookup.status;
    return problem(
      status,
      status === 404 ? 'NOT_FOUND' : 'UPLOAD_FAILED',
      'That image is not available.',
    );
  }

  let publicUrl: string | undefined;
  try {
    const details = (await lookup.json()) as { items?: { type?: string; url?: string }[] };
    const item = details.items?.length === 1 ? details.items[0] : undefined;
    if (item?.type === 'file' && item.url?.startsWith('https://')) publicUrl = item.url;
  } catch {
    // Falls through to the 502 below.
  }
  if (!publicUrl) return problem(502, 'UPLOAD_FAILED', 'That image is not available.');

  // The bytes are public: fetched without the token, which stays with the service.
  const response = await fetchImpl(publicUrl);
  if (!response.ok) {
    return problem(
      response.status === 404 ? 404 : 502,
      response.status === 404 ? 'NOT_FOUND' : 'UPLOAD_FAILED',
      'That image is not available.',
    );
  }

  const headers = new Headers();
  for (const header of ['content-length', 'etag', 'last-modified']) {
    const value = response.headers.get(header);
    if (value) headers.set(header, value);
  }
  // From the name, which FILENAME has already limited to images: the file's host may call it
  // something else.
  headers.set('content-type', typeOf(name));
  // `private`, because it is served behind a session. An hour is enough that a list of icons is
  // fetched once per visit rather than once per render.
  headers.set('cache-control', 'private, max-age=3600');
  // The service decides the content type; this stops a browser deciding otherwise.
  headers.set('x-content-type-options', 'nosniff');
  headers.set('content-security-policy', SANDBOX);

  return new Response(response.body, { status: 200, headers });
}

export async function proxyToUploads(
  request: Request,
  env: UploadsEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  if (!env.UPLOADS_ORIGIN) return unconfigured('UPLOADS_ORIGIN');
  if (!env.UPLOADS_TOKEN) return unconfigured('UPLOADS_TOKEN');

  const { pathname } = new URL(request.url);
  const name = pathname.startsWith('/uploads/') ? pathname.slice('/uploads/'.length) : '';

  if (request.method === 'POST' && name === '') return upload(request, env, fetchImpl);
  if (request.method === 'GET' && name !== '') {
    return read(decodeURIComponent(name), env, fetchImpl);
  }

  return problem(
    405,
    'BAD_REQUEST',
    'Use POST /uploads to add a file, GET /uploads/<name> to read one.',
  );
}
