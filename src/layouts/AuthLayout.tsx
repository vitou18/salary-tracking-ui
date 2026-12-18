import { Outlet } from 'react-router-dom';
import { BrandMark } from './BrandMark';

/** Log in, Register, Forgot and Reset password: one centred column, no sidebar. */
export function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col items-center px-6 py-14 sm:justify-center">
      <main className="flex w-full max-w-[400px] flex-col items-center">
        <BrandMark />
        <div className="mt-6 w-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
