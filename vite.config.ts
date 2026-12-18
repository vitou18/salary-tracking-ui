/// <reference types="vitest" />
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      // UI and API share one origin in every environment, so cookies need no CORS setup.
      proxy: {
        '/api': { target: env.API_PROXY_TARGET || 'http://localhost:8787', changeOrigin: true },
      },
    },
    build: {
      rollupOptions: {
        output: {
          // Libraries in a few files of their own (M11): they change far less often than the
          // app, so a release leaves them cached. Pages are split by the router (lazy imports).
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (
              /[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run)[\\/]/.test(
                id,
              )
            )
              return 'react';
            if (/[\\/](zod|react-hook-form|@hookform)[\\/]/.test(id)) return 'forms';
            if (/[\\/](@tanstack|axios)[\\/]/.test(id)) return 'data';
            if (/[\\/](i18next|react-i18next)[\\/]/.test(id)) return 'i18n';
            // Everything else is placed by Rollup: small libraries ride with the code using them,
            // and the mock API stays in its own file, loaded only in mock builds.
            return undefined;
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      // Playwright owns tests/e2e.
      exclude: ['**/node_modules/**', 'tests/e2e/**'],
    },
  };
});
