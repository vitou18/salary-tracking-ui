import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { Placeholder } from '@/pages/Placeholder';

/**
 * PLAN.md §6. Placeholders are replaced by each module's pages. Route guards (signed in or
 * not) arrive with the auth screens in M2.
 */
export const routes: RouteObject[] = [
  {
    element: <AuthLayout />,
    children: [
      { path: 'login', element: <Placeholder title="login" module="M2" /> },
      { path: 'register', element: <Placeholder title="register" module="M2" /> },
      { path: 'forgot-password', element: <Placeholder title="forgotPassword" module="M2" /> },
      { path: 'reset-password', element: <Placeholder title="resetPassword" module="M2" /> },
    ],
  },
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <Placeholder title="dashboard" module="M7" /> },
      { path: 'reports', element: <Placeholder title="reports" module="M8" /> },
      {
        path: 'settings',
        children: [
          { index: true, element: <Placeholder title="settings" module="M10" /> },
          { path: 'profile', element: <Placeholder title="settingsProfile" module="M10" /> },
          { path: 'income', element: <Placeholder title="settingsIncome" module="M4" /> },
          { path: 'categories', element: <Placeholder title="settingsCategories" module="M5" /> },
          { path: 'alerts', element: <Placeholder title="settingsAlerts" module="M9" /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

/** Opt in to React Router v7 behaviour now, so the upgrade changes nothing. */
export const ROUTER_FUTURE = {
  v7_relativeSplatPath: true,
  v7_fetcherPersist: true,
  v7_normalizeFormMethod: true,
  v7_partialHydration: true,
  v7_skipActionErrorRevalidation: true,
} as const;

export function createRouter() {
  return createBrowserRouter(routes, { future: ROUTER_FUTURE });
}
