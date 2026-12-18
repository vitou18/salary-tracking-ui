import type { QueryClient } from '@tanstack/react-query';
import { queryKeys } from './queryKeys';

/**
 * What happens when the API says SESSION_EXPIRED. Only a session we knew about can expire:
 * the `/me` check on the Log in page is also a 401 and must not bounce anywhere.
 */
export function handleSessionExpired(
  queryClient: QueryClient,
  location: { pathname: string; search: string },
  navigate: (to: string) => void,
): void {
  if (queryClient.getQueryData(queryKeys.me) === undefined) return;
  queryClient.clear();
  const here = location.pathname + location.search;
  const next = here === '/' ? '' : `&next=${encodeURIComponent(here)}`;
  navigate(`/login?expired=1${next}`);
}
