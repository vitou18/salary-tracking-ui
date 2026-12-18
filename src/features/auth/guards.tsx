import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom';
import { ErrorState, Loading } from '@/components/ui';
import { BrandMark } from '@/layouts/BrandMark';
import { isSignedOut, safeNext, useMe, useProfilePreferences } from './session';

function Splash() {
  return (
    <Loading className="flex min-h-dvh items-center justify-center">
      <span className="motion-safe:animate-pulse">
        <BrandMark />
      </span>
    </Loading>
  );
}

/** Signed-in pages. No session → Log in, remembering where the user was going. */
export function RequireAuth() {
  const location = useLocation();
  const me = useMe();
  useProfilePreferences(me.data);

  if (me.data) return <Outlet />;
  if (me.isPending) return <Splash />;
  if (isSignedOut(me.error)) {
    const next = location.pathname + location.search;
    return (
      <Navigate to={next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`} replace />
    );
  }
  return (
    <main className="flex min-h-dvh items-center justify-center">
      <ErrorState error={me.error} onRetry={() => void me.refetch()} />
    </main>
  );
}

/**
 * Log in and Register: someone already signed in goes straight to the app, to `?next=` if
 * there is one. This also runs the moment Log in succeeds (the profile lands in the cache), so
 * it must agree with Log in about where to go.
 */
export function RedirectIfAuthed() {
  const me = useMe();
  const [params] = useSearchParams();
  if (me.data) return <Navigate to={safeNext(params.get('next'))} replace />;
  if (me.isPending) return <Splash />;
  // Signed out, or the API is unreachable: either way the form is the right thing to show.
  return <Outlet />;
}
