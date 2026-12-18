import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { ForgotPasswordPage } from '@/features/auth/ForgotPasswordPage';
import { RedirectIfAuthed, RequireAuth } from '@/features/auth/guards';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { ResetPasswordPage } from '@/features/auth/ResetPasswordPage';
import { IncomePage } from '@/features/settings/income/IncomePage';
import { CategoriesPage } from '@/features/settings/categories/CategoriesPage';
import { DevicesPage } from '@/features/settings/profile/DevicesPage';
import { PasswordPage } from '@/features/settings/profile/PasswordPage';
import { ProfilePage } from '@/features/settings/profile/ProfilePage';
import { SettingsHome } from '@/features/settings/SettingsHome';
import { settingsHandle } from '@/features/settings/settingsRoutes';
import { SettingsLayout } from '@/features/settings/SettingsLayout';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { AlertsPage } from '@/features/settings/alerts/AlertsPage';

/** PLAN.md §6. */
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
              { index: true, element: <SettingsHome /> },
              {
                path: 'profile',
                element: <ProfilePage />,
                handle: settingsHandle('pages.settingsProfile'),
              },
              {
                path: 'income',
                element: <IncomePage />,
                handle: settingsHandle('pages.settingsIncome'),
              },
              {
                path: 'categories',
                element: <CategoriesPage />,
                handle: settingsHandle('pages.settingsCategories'),
              },
              {
                path: 'alerts',
                element: <AlertsPage />,
                handle: settingsHandle('pages.settingsAlerts'),
              },
              {
                path: 'password',
                element: <PasswordPage />,
                handle: settingsHandle('pages.settingsPassword'),
              },
              {
                path: 'devices',
                element: <DevicesPage />,
                handle: settingsHandle('pages.settingsDevices'),
              },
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
