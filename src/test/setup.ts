import '@testing-library/jest-dom/vitest';
import '@/i18n';
import { cleanup, configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetDb } from '@/mocks/db';
import { server } from '@/mocks/node';

// jsdom has no canvas; axe probes it. Answer "no canvas" instead of logging an error.
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = (() =>
    null) as typeof HTMLCanvasElement.prototype.getContext;
}

// Pages load on first visit (lazy routes, M11). The first test in a file also pays for
// compiling that page, which can pass the default 1 s wait when every file runs at once.
configure({ asyncUtilTimeout: 3000 });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetDb();
  cleanup();
});
afterAll(() => server.close());
