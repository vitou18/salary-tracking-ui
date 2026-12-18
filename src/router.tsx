import { lazy, type ComponentType } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { RedirectIfAuthed, RequireAuth } from '@/features/auth/guards';
import { settingsHandle } from '@/features/settings/settingsRoutes';
import { SettingsLayout } from '@/features/settings/SettingsLayout';
import { AppLayout } from '@/layouts/AppLayout';
import { AuthLayout } from '@/layouts/AuthLayout';
// Kept in the main bundle: it is tiny and sits outside the layouts' loading fallback.
import { NotFoundPage } from '@/pages/NotFoundPage';

/**
 * Every page is its own file, fetched on first visit (M11 performance): Log in does not
 * download the dashboard, and a release only changes the pages that changed. The layouts stay
 * in the main bundle and show a skeleton while a page loads (PageOutlet).
 */
function page<M>(load: () => Promise<M>, name: keyof M) {
  return lazy(() => load().then((m) => ({ default: m[name] as ComponentType })));
}

const ForgotPasswordPage = page(
  () => import('@/features/auth/ForgotPasswordPage'),
  'ForgotPasswordPage',
);
const LoginPage = page(() => import('@/features/auth/LoginPage'), 'LoginPage');
const RegisterPage = page(() => import('@/features/auth/RegisterPage'), 'RegisterPage');
const ResetPasswordPage = page(
  () => import('@/features/auth/ResetPasswordPage'),
  'ResetPasswordPage',
);
const IncomePage = page(() => import('@/features/settings/income/IncomePage'), 'IncomePage');
const CategoriesPage = page(
  () => import('@/features/settings/categories/CategoriesPage'),
  'CategoriesPage',
);
const DevicesPage = page(() => import('@/features/settings/profile/DevicesPage'), 'DevicesPage');
const PasswordPage = page(() => import('@/features/settings/profile/PasswordPage'), 'PasswordPage');
const ProfilePage = page(() => import('@/features/settings/profile/ProfilePage'), 'ProfilePage');
const SettingsHome = page(() => import('@/features/settings/SettingsHome'), 'SettingsHome');
const DashboardPage = page(() => import('@/features/dashboard/DashboardPage'), 'DashboardPage');
const ReportsPage = page(() => import('@/features/reports/ReportsPage'), 'ReportsPage');
const AlertsPage = page(() => import('@/features/settings/alerts/AlertsPage'), 'AlertsPage');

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
