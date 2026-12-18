/**
 * Shows when the browser answers /api itself (VITE_USE_MOCKS=true), so nobody mistakes the
 * mock's demo data, or its "wrong password" for an account it has never seen, for the real API.
 * Not translated on purpose: it is a developer signal, never seen in a real build.
 */
export function MockApiBadge({
  enabled = import.meta.env.VITE_USE_MOCKS === 'true',
}: {
  enabled?: boolean;
}) {
  if (!enabled) return null;
  return (
    <div
      role="note"
      title="VITE_USE_MOCKS=true: /api is answered in the browser by MSW (src/mocks), not by the API. Set it to false and restart pnpm dev to use the real API."
      className="pointer-events-none fixed left-1/2 top-1 z-[60] -translate-x-1/2 rounded-pill border border-warning-border bg-warning-tint px-2.5 py-1 text-label font-semibold text-warning shadow-card"
    >
      Mock API
    </div>
  );
}
