# Salary Tracking — web app

`salary-tracking-ui`: the browser app for Salary Tracking. Each user sets a monthly salary, logs
spending, and sees where the money goes. It is built with React and Tailwind CSS, deployed to
Cloudflare Pages, and talks **only** to the API at `/api/v1`.

- Plan and slice checklist: [PLAN.md](PLAN.md)
- API docs pack, one page per module: [docs/api/](docs/api/)
- Screen designs: [docs/design/](docs/design/)

## Run it locally

You need:

| Tool    | Version           | Check with                                 |
| ------- | ----------------- | ------------------------------------------ |
| Node.js | 22 (see `.nvmrc`) | `node -v`                                  |
| pnpm    | 12                | `pnpm -v` (install with `corepack enable`) |
| Git     | any recent        | `git --version`                            |

```sh
git clone <repo-url> salary-tracking-ui
cd salary-tracking-ui
pnpm install                 # also installs the Git pre-commit hook
cp .env.example .env         # mocks on: no API needed (.env.local overrides .env)
pnpm dev                     # http://localhost:5173
```

With `VITE_USE_MOCKS=true` the browser answers `/api` calls itself (MSW, `src/mocks/`), from
sample data in the API docs pack. The mock keeps its data in this browser between reloads. Log in with
`sok@example.com` / `correct horse battery staple`, or register a new account. The reset link
from Forgot password is printed in the browser console; `/reset-password?token=demo-reset-token`
also works. The demo account has an income, six categories with some spending this month and one
archived category. Accounts saved in this browser before a module arrived lack its sample data. To start over, run `localStorage.removeItem('st-mock-db')` in the console. To use a real API instead, run it with `wrangler dev` on port
8787, set `VITE_USE_MOCKS=false`, and the dev server proxies `/api` to `API_PROXY_TARGET`.

## Scripts

| Script                              | What it does                                                                                                                 |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                          | Dev server on port 5173                                                                                                      |
| `pnpm build` / `pnpm preview`       | Type-check and build to `dist/` / serve the build                                                                            |
| `pnpm test` / `pnpm test:watch`     | Vitest + React Testing Library, API mocked with MSW                                                                          |
| `pnpm storybook`                    | Component workshop on port 6006 (light/dark and en/km in the toolbar)                                                        |
| `pnpm test:e2e`                     | Playwright, desktop and phone, against the mock API (`vite --mode e2e`). First time: `pnpm exec playwright install chromium` |
| `pnpm lint` / `pnpm lint:fix`       | ESLint over the whole repo                                                                                                   |
| `pnpm typecheck`                    | `tsc --noEmit`                                                                                                               |
| `pnpm format` / `pnpm format:check` | Prettier write / check                                                                                                       |
| `pnpm pages:dev`                    | Serve `dist/` with the Pages Function, like Cloudflare does                                                                  |
| `pnpm gen:api`                      | `src/api/schema.d.ts` from `OPENAPI_URL`, once the API publishes it                                                          |

## Where things are

| Folder                 | What                                                                                                              |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `src/api/`             | Axios client (cookie, CSRF header, 401 handling), error type, types                                               |
| `src/components/ui/`   | Shared components (`import { Button } from '@/components/ui'`), each with stories; a test runs axe on every story |
| `src/layouts/`         | `AuthLayout`, `AppLayout` (sidebar + top bar; bottom bar on phones)                                               |
| `src/features/<name>/` | One module's pages, components and TanStack Query hooks                                                           |
| `src/i18n/`            | `en.json`, `km.json`. Keys are typed; a test checks both files match                                              |
| `src/styles/`          | Design tokens as CSS variables, light and dark (`html.dark`)                                                      |
| `src/mocks/`           | MSW handlers and fixtures from the API docs pack                                                                  |

## CI and deploys

`.github/workflows/ci.yml` runs on every pull request and on pushes to `develop` and `main`:
format check, lint, type check, tests, build. When those pass, the build goes to Cloudflare
Pages with `wrangler pages deploy`:

| Branch    | Goes to                                                  | `/api` answered by                  |
| --------- | -------------------------------------------------------- | ----------------------------------- |
| `main`    | Production (custom domain)                               | API Worker route on the same domain |
| any other | Preview, `https://<branch>.salary-tracking-ui.pages.dev` | `functions/api` → staging API       |

On `*.pages.dev` nothing routes `/api` to the Worker, so the Pages Function in `functions/api/`
forwards it to `API_ORIGIN` (set in `wrangler.toml`). The app and the API stay on one origin
and the session cookie works the same as in production. `public/_redirects` sends every other
path to `index.html` so reloading `/reports` works.

**One-time setup (owner):**

1. Create the Pages project: `pnpm exec wrangler pages project create salary-tracking-ui
--production-branch main`.
2. In the GitHub repo, add secrets `CLOUDFLARE_API_TOKEN` (template "Cloudflare Pages: Edit") and
   `CLOUDFLARE_ACCOUNT_ID`.
3. Put the real API hosts in `wrangler.toml` (`API_ORIGIN`, production and preview).
4. Add the custom domain to the Pages project, and the API Worker route `<domain>/api/*`.
5. The staging API must accept the preview origins (`https://*.salary-tracking-ui.pages.dev`)
   in `APP_ORIGIN`, or every change answers `403 CSRF_FAILED`.
6. Protect `main` and `develop`: pull request with one review, and the **CI / Lint, types,
   tests, build** check must pass.

Wrangler 4 needs Node 22.19 or later. CI already uses it; locally you only need it for
`pages:dev` or a manual deploy.

## Before each commit

Husky runs **lint-staged** on the files you staged: ESLint with `--fix`, then Prettier. If
something cannot be fixed automatically the commit stops. Fix it and commit again; do not skip
the hook.

## Branches

- `main`: production. Cloudflare Pages deploys it.
- `develop`: integration. Feature branches (`feat/m6-add-spending`, …) merge here through a
  reviewed merge request.

Protect both branches on the Git host: no direct pushes, at least one review, and the CI
pipeline must pass.

## Rules that are easy to break

- The session is an **HttpOnly cookie** set by the API. Never store a token, and never use
  `localStorage` or `sessionStorage` for session data. ESLint blocks both.
- Every request that changes data sends `X-Requested-With: salary-tracking`.
- No Supabase URL, key or call anywhere in this repo.
- Money is shown in **one currency at a time**: the one the user selected. USD and KHR amounts
  are never shown side by side and never added together.
