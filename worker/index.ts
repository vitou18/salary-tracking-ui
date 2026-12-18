import { proxyToApi } from './apiProxy';

interface Env {
  /** The built app (dist/), from [assets] in wrangler.toml. */
  ASSETS: Fetcher;
  /** Where /api/* goes: wrangler.toml [vars]. */
  API_ORIGIN?: string;
}

/**
 * The app as a Cloudflare Worker with static assets. Cloudflare serves the files in dist/
 * itself, and any other path gets index.html so React Router can take over
 * (not_found_handling = "single-page-application"). Only /api/* runs this code
 * (run_worker_first), and is forwarded to the API.
 */
export default {
  fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      return proxyToApi(request, env.API_ORIGIN);
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
