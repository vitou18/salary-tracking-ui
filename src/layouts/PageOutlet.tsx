import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Loading, Skeleton } from '@/components/ui';

/**
 * The route's page, which is loaded on first visit (src/router.tsx): until its code arrives,
 * a quiet skeleton in place of the page, while the layout around it stays.
 */
export function PageOutlet() {
  return (
    <Suspense
      fallback={
        <Loading className="space-y-section">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-40 rounded-card" />
        </Loading>
      }
    >
      <Outlet />
    </Suspense>
  );
}
