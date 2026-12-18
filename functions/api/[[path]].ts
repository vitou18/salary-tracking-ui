/**
 * Cloudflare Pages Function: forwards /api/* to the API so the app and the API share one origin
 * on *.pages.dev too (branch previews). The session cookie is then first-party, exactly as in
 * production, where the API Worker route answers /api/* and this function never runs.
 */
interface Env {
  API_ORIGIN?: string;
}

export async function proxyToApi(
  request: Request,
  apiOrigin: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<Response> {
  if (!apiOrigin) {
    return Response.json(
      {
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'API_ORIGIN is not set for this Pages environment.',
        },
      },
      { status: 503 },
    );
  }
  const incoming = new URL(request.url);
  const target = new URL(incoming.pathname + incoming.search, apiOrigin);
  // Copied entry by entry: `new Headers(otherHeaders)` is not reliable across runtimes.
  const headers = new Headers();
  request.headers.forEach((value, name) => {
    if (name !== 'host') headers.set(name, value);
  });
  headers.set('X-Forwarded-Host', incoming.host);
  headers.set('X-Forwarded-Proto', incoming.protocol.replace(':', ''));

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  // The response goes back untouched, Set-Cookie included: the cookie lands on this host.
  return fetchImpl(target.toString(), {
    method: request.method,
    headers,
    body: hasBody ? request.body : null,
    redirect: 'manual',
  });
}

export const onRequest: PagesFunction<Env> = ({ request, env }) =>
  proxyToApi(request, env.API_ORIGIN);
