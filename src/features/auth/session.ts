import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '@/api/errors';
import { getMe, patchMe } from '@/api/me';
import type { Me } from '@/api/types';
import { queryKeys } from '@/lib/queryKeys';
import { setDarkMode } from '@/lib/theme';
import { logout } from './api';

/**
 * "Am I signed in?" is `GET /me`, asked once on start and kept (PLAN.md §4). Nothing about
 * the session is stored in the browser; the cookie is invisible to the UI.
 */
export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: getMe,
    retry: false,
    staleTime: Infinity,
  });
}

export const isSignedOut = (error: unknown) => error instanceof ApiError && error.status === 401;

/** The signed-in user. Only call it under <RequireAuth>, where the profile is loaded. */
export function useCurrentUser(): Me {
  const { data } = useMe();
  if (!data) throw new Error('useCurrentUser outside <RequireAuth>');
  return data;
}

/** The profile's language and dark mode win over the browser's once it is known. */
export function useProfilePreferences(me: Me | undefined) {
  const { i18n } = useTranslation();
  useEffect(() => {
    if (!me) return;
    if (i18n.language !== me.language) void i18n.changeLanguage(me.language);
    setDarkMode(me.darkMode);
  }, [me, i18n]);
}

/**
 * Where to go after Log in. Only paths inside this app: `//evil.example` or a full URL would
 * otherwise turn the login page into an open redirect.
 */
export function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '/';
  return raw;
}

/** After a sign-in: keep the profile the API returned and go on, without a second /me call. */
export function useSignedIn() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return (me: Me, next = '/') => {
    queryClient.setQueryData(queryKeys.me, me);
    navigate(safeNext(next), { replace: true });
  };
}

/** Forget everything about the account in memory and go to Log in. */
export function useSignedOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return (search = '') => {
    queryClient.clear();
    navigate(`/login${search}`, { replace: true });
  };
}

/**
 * PATCH /me. The answer is the whole profile, so it replaces the cached one and every screen
 * follows: the currency picks its block, `useProfilePreferences` applies language and dark mode.
 */
export function useUpdateMe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: patchMe,
    onSuccess: (me) => queryClient.setQueryData(queryKeys.me, me),
  });
}

export function useLogout() {
  const signedOut = useSignedOut();
  return useMutation({ mutationFn: logout, onSuccess: () => signedOut() });
}
