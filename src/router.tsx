import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { RedirectIfAuthed, RequireAuth } from '@/features/auth/guards';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { IncomePage } from '@/features/settings/income/IncomePage';
import { CategoriesPage } from '@/features/settings/categories/CategoriesPage';
import { ProfilePage } from '@/features/settings/profile/ProfilePage';
import { SettingsLayout } from '@/features/settings/SettingsLayout';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { Placeholder } from '@/pages/Placeholder';

/** PLAN.md §6. Placeholders are replaced by each module's pages. */
export const routes: RouteObject[] = [
  {
    // Signed-out only: someone with a session goes straight to the app.
    element: <RedirectIfAuthed />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'register', element: <RegisterPage /> },
        ],
      },
    ],
  },
  {
    // Reachable either way: the reset link may be opened while signed in.
    element: <AuthLayout />,
    children: [
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'reports', element: <ReportsPage /> },
          {
            path: 'settings',
            element: <SettingsLayout />,
            children: [
              // The phone list page from the Settings design arrives with M10.
              { index: true, element: <Navigate to="profile" replace /> },
              { path: 'profile', element: <ProfilePage /> },
              { path: 'income', element: <IncomePage /> },
              { path: 'categories', element: <CategoriesPage /> },
              { path: 'alerts', element: <Placeholder title="settingsAlerts" module="M9" /> },
            ],
          },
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
