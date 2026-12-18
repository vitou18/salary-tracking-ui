import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { setSessionExpiredHandler } from '@/api/client';
import { signInDemo } from '@/mocks/db';
import { handleSessionExpired } from '@/lib/sessionExpiry';
import { ROUTER_FUTURE, routes } from '@/router';

/**
 * The whole app at `path`, against the mock API, wired exactly as App.tsx wires it.
 * `signedIn` starts with the demo user's session, as if they had logged in earlier.
 */
export function renderApp(path: string, { signedIn = false }: { signedIn?: boolean } = {}) {
  if (signedIn) signInDemo();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path], future: ROUTER_FUTURE });
  setSessionExpiredHandler(() =>
    handleSessionExpired(
      queryClient,
      router.state.location,
      (to) => void router.navigate(to, { replace: true }),
    ),
  );
  const utils = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
    </QueryClientProvider>,
  );
  return { ...utils, router, queryClient };
}
