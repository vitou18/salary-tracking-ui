import { proxyToApi } from './apiProxy';
import { proxyToUploads, type UploadsEnv } from './uploadsProxy';

interface Env extends UploadsEnv {
  /** The built app (dist/), from [assets] in wrangler.toml. */
  ASSETS: Fetcher;
  /** Where /api/* goes: wrangler.toml [vars]. */
  API_ORIGIN?: string;
}

/**
 * The app as a Cloudflare Worker with static assets. Cloudflare serves the files in dist/
 * itself, and any other path gets index.html so React Router can take over
 * (not_found_handling = "single-page-application"). Only /api/* and /uploads/* run this code
 * (run_worker_first): /api/* is forwarded to the API, /uploads/* to the file service with the
 * token added -- see uploadsProxy.ts for why that token belongs here and not in the bundle.
 */
export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      return proxyToApi(request, env.API_ORIGIN);
    }
    if (pathname === '/uploads' || pathname.startsWith('/uploads/')) {
      return proxyToUploads(request, env);
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
