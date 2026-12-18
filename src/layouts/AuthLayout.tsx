import { PageOutlet } from '@/layouts/PageOutlet';

/** Log in, Register, Forgot and Reset password: one narrow column, no navigation. */
export function AuthLayout() {
  return (
    <div className="flex min-h-dvh justify-center px-6 py-10 sm:items-center">
      <main className="w-full max-w-[400px]">
        <PageOutlet />
      </main>
    </div>
  );
}
