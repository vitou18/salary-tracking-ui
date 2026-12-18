import { setupWorker } from 'msw/browser';
import { getDb, saveDb } from './db';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);

declare global {
  interface Window {
    /** Mock-only controls for end-to-end tests (tests/e2e). Exists only with VITE_USE_MOCKS. */
    __mockApi?: { expireSession: () => void };
  }
}

window.__mockApi = {
  /** The cookie dies: as after 30 idle days, or a password reset on another device. */
  expireSession() {
    getDb().currentSessionId = null;
    saveDb();
  },
};
