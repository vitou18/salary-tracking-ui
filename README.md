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
cp .env.example .env.local   # mocks on: no API needed
pnpm dev                     # http://localhost:5173
```

With `VITE_USE_MOCKS=true` the browser answers `/api` calls itself (MSW, `src/mocks/`), from
sample data in the API docs pack. To use a real API instead, run it with `wrangler dev` on port
8787, set `VITE_USE_MOCKS=false`, and the dev server proxies `/api` to `API_PROXY_TARGET`.

## Scripts

| Script                              | What it does                                                        |
| ----------------------------------- | ------------------------------------------------------------------- |
| `pnpm dev`                          | Dev server on port 5173                                             |
| `pnpm build` / `pnpm preview`       | Type-check and build to `dist/` / serve the build                   |
| `pnpm test` / `pnpm test:watch`     | Vitest + React Testing Library, API mocked with MSW                 |
| `pnpm lint` / `pnpm lint:fix`       | ESLint over the whole repo                                          |
| `pnpm typecheck`                    | `tsc --noEmit`                                                      |
| `pnpm format` / `pnpm format:check` | Prettier write / check                                              |
| `pnpm gen:api`                      | `src/api/schema.d.ts` from `OPENAPI_URL`, once the API publishes it |

## Where things are

| Folder                 | What                                                                 |
| ---------------------- | -------------------------------------------------------------------- |
| `src/api/`             | Axios client (cookie, CSRF header, 401 handling), error type, types  |
| `src/layouts/`         | `AuthLayout`, `AppLayout` (sidebar + top bar; bottom bar on phones)  |
| `src/features/<name>/` | One module's pages, components and TanStack Query hooks              |
| `src/i18n/`            | `en.json`, `km.json`. Keys are typed; a test checks both files match |
| `src/styles/`          | Design tokens as CSS variables, light and dark (`html.dark`)         |
| `src/mocks/`           | MSW handlers and fixtures from the API docs pack                     |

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
