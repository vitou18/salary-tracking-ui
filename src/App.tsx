import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router-dom';
import { setSessionExpiredHandler } from '@/api/client';
import { createQueryClient } from '@/lib/queryClient';
import { handleSessionExpired } from '@/lib/sessionExpiry';
import { MockApiBadge } from '@/layouts/MockApiBadge';
import { createRouter } from '@/router';

export function App({ queryClient: given }: { queryClient?: QueryClient } = {}) {
  const [queryClient] = useState(() => given ?? createQueryClient());
  const [router] = useState(createRouter);

  useEffect(() => {
    // One cookie, no refresh step: a dead session clears every cached answer and goes to Log in.
    setSessionExpiredHandler(() =>
      handleSessionExpired(
        queryClient,
        router.state.location,
        (to) => void router.navigate(to, { replace: true }),
      ),
    );
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
      <MockApiBadge />
    </QueryClientProvider>
  );
}
