# Salary Tracking — UI project plan

Repository: `salary-tracking-ui` · Status: plan only, no code yet · As of 2026-12-14

The UI is a single-page web app built with **React + Tailwind CSS**, deployed to **Cloudflare Pages**. It talks **only to the API** (`/api/v1`) and never to Supabase. Each module's screens are built only after that module's API and API docs pack are delivered.

Design source: the Salary Tracking design canvas, with the **Screens** page for layouts and the **Components & icons** page for the template (colours, type, buttons, inputs, cards, navigation, 30 icons).

---

## 1. Overview

Each user sets a monthly salary, logs spending, and sees where the money goes, with a warning when today's spending is too high.

Screens in v1:

- Log in, Register (with quick setup: income, currency), Forgot and Reset password
- Dashboard: summary cards, overspend banner, "where your money goes", daily chart, recent spending
- Add / edit spending (pop-up)
- Reports: month switcher, daily chart vs limit, by category vs last month, past months, searchable spending list, CSV export
- Settings tabs: Profile & app, Salary & income, Categories, Spending alerts

## 2. Scope

| In scope (v1)                                              | Out of scope                                      |
| ---------------------------------------------------------- | ------------------------------------------------- |
| Responsive web: desktop first, usable at phone width       | Native mobile app, offline mode                   |
| Light and dark mode                                        | Custom themes per user                            |
| English and Khmer                                          | Other languages                                   |
| USD and KHR, one at a time: the currency the user selected | Currency conversion, both currencies side by side |
| Alerts shown as a banner in the app                        | Email, SMS or push notifications                  |
| CSV download (file comes from the API)                     | PDF export, printing layouts                      |
| Email + password auth screens                              | Google or social login buttons                    |

**Rules:** only open-source packages; no Supabase keys or calls in the UI; build only from the design and the API docs.

## 3. Tech stack

| Need                         | Choice                                                                                                                  | Licence    |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------- |
| Language                     | TypeScript 5                                                                                                            | Apache-2.0 |
| Framework and build          | React 18 + Vite 5                                                                                                       | MIT        |
| Styling                      | Tailwind CSS 3 (tokens from the Components & icons page)                                                                | MIT        |
| Routing                      | React Router 6                                                                                                          | MIT        |
| Server data, caching         | TanStack Query 5                                                                                                        | MIT        |
| HTTP client                  | Axios (one instance with `withCredentials: true`, CSRF header, and an interceptor that sends the user to Log in on 401) | MIT        |
| API types                    | openapi-typescript, generated from the API's `openapi.json`                                                             | MIT        |
| Forms and validation         | React Hook Form + Zod                                                                                                   | MIT        |
| Charts                       | Recharts                                                                                                                | MIT        |
| Icons                        | Lucide (lucide-react), matching the icon sheet                                                                          | ISC        |
| Dates                        | date-fns + date-fns-tz                                                                                                  | MIT        |
| Translation                  | i18next + react-i18next                                                                                                 | MIT        |
| Khmer font                   | Noto Sans Khmer (self-hosted font files)                                                                                | OFL        |
| Accessible pop-ups, menus    | Headless UI                                                                                                             | MIT        |
| Component workshop           | Storybook                                                                                                               | MIT        |
| Unit and component tests     | Vitest + React Testing Library                                                                                          | MIT        |
| End-to-end tests             | Playwright                                                                                                              | Apache-2.0 |
| Mock API before the real one | MSW (Mock Service Worker), from `openapi.json`                                                                          | MIT        |

**Tooling:** Git, pnpm, ESLint, Prettier, Husky + lint-staged, Wrangler CLI (for Pages), GitHub Actions or GitLab CI. No Docker.

## 4. How the UI fits in

```mermaid
flowchart LR
  B["Browser"] --> CF["Cloudflare<br/>DNS · TLS · CDN"]
  CF -->|app.example.com| P["Cloudflare Pages<br/>React build (static files)"]
  CF -->|/api/*| W["API Worker<br/>Express"]
  P -. "Axios calls /api/v1, HttpOnly cookies sent by the browser" .-> W
  W --> H["Hyperdrive"] --> S["Supabase Cloud<br/>PostgreSQL only"]
```

- UI and API share one domain (`/api/*` is routed to the Worker), so no cross-origin setup is needed in production.
- Session uses **HttpOnly cookies only**, set by the API. The UI never sees, stores or sends a token: no localStorage, no sessionStorage, no `Authorization` header. The browser sends the cookies by itself.
- Axios sends `X-Requested-With: salary-tracking` on every request that changes data (the API's CSRF check).
- On a 401, the Axios interceptor clears the cached user and sends the user to Log in (one session cookie, no refresh step).
- "Am I logged in?" comes from `GET /me` on app start, not from anything stored in the browser.
- Every request and response type comes from the generated `openapi.json` types, never hand-written.

**Environments:** local (Vite dev server, proxying `/api` to `wrangler dev` or to MSW mocks), preview (Pages preview URL per branch, against the staging API), production (`main` → Pages production).

## 5. Folder structure

```
salary-tracking-ui/
  src/
    main.tsx  App.tsx  router.tsx
    api/               axios client, interceptors, generated types (openapi-typescript)
    components/ui/     Button, Input, Select, Textarea, Toggle, Checkbox, Segmented,
                       Chip, Badge, ProgressBar, Icon, Card, StatCard, AlertBanner,
                       Modal, Table, Tabs, Pagination, MonthSwitcher, EmptyState, Skeleton
    layouts/           AuthLayout, AppLayout (sidebar + top bar)
    features/
      auth/            pages, forms, useLogin, useRegister …
      dashboard/
      expenses/        AddSpendingModal, useExpenses, useCreateExpense …
      reports/
      settings/        profile/, income/, categories/, alerts/
    hooks/             useAuth, useMonth, useCurrency
    i18n/              en.json  km.json
    lib/               money format, date helpers, query keys
    mocks/             MSW handlers generated from openapi.json
    styles/            tailwind.css (design tokens)
  tests/e2e/           Playwright flows
  worker/              Cloudflare Worker: forwards /api/* to the API (static files and the SPA fallback come from [assets])
  tailwind.config.ts  vite.config.ts  .env.example
```

Each feature folder holds its pages, its own components and its TanStack Query hooks.

## 6. Pages and routes

| Route                             | Screen                           | API it needs                        |
| --------------------------------- | -------------------------------- | ----------------------------------- |
| /login                            | Log in                           | Auth                                |
| /register                         | Register + quick setup           | Auth, Income                        |
| /forgot-password, /reset-password | Password reset                   | Auth                                |
| /                                 | Dashboard                        | Dashboard, Alerts                   |
| (pop-up on any page)              | Add / edit spending              | Expenses, Categories, Recurring     |
| /reports                          | Reports                          | Reports, Expenses                   |
| /settings                         | Settings list (design: Settings) | Profile, Income, Categories, Alerts |
| /settings/profile                 | Profile & app                    | Profile                             |
| /settings/income                  | Salary & income                  | Income                              |
| /settings/categories              | Categories                       | Categories                          |
| /settings/alerts                  | Spending alerts                  | Alerts                              |

## 7. Modules, phases and slices (UI side)

A **phase** has one clear result. A **slice** is one task of about half a day to two days. Feature modules start only when their **API docs pack** is delivered, then run **UI → UI test**.

### M0 — Foundation

**Phase 0.1 — Repository and tooling**

- [x] Create repo, `main` and `develop`, protected merge rules _(protection is set on the Git host once the remote exists)_
- [x] TypeScript, ESLint, Prettier, Husky + lint-staged
- [x] README: run locally in under 10 minutes

**Phase 0.2 — App skeleton**

- [x] Vite + React + TypeScript, Tailwind with the design tokens
- [x] Router with AuthLayout and AppLayout (sidebar, top bar), 404 page
- [x] Axios client, TanStack Query provider, i18next with `en` and `km`
- [x] Dark mode on the `html` class
- [x] Type generation script from the API's `openapi.json`; MSW set up

**Phase 0.3 — CI/CD**

- [x] Pipeline on every merge request: lint, type check, unit tests
- [x] Cloudflare Pages project: preview per branch, `main` to production _(GitHub Actions + `wrangler pages deploy`; the owner creates the project and adds the two secrets, see README)_ _(2026-12-18: replaced by a Worker with static assets, deployed by Cloudflare Workers Builds; see decisions)_
- [x] `_redirects` SPA fallback

### M3 — Component library (from the Components & icons page)

Needs no API, so it starts on day one.

**Phase 3.1 — Tokens**

- [x] Colours, category colours, type sizes, spacing, radius as Tailwind theme, light and dark

**Phase 3.2 — Base components**

- [x] Button (primary, secondary, tonal, text, danger, icon, disabled)
- [x] Input (with error state), Select, Textarea
- [x] Toggle, Checkbox, Segmented control, Chip, Badge, ProgressBar, Icon

**Phase 3.3 — Composite components**

- [x] Card, StatCard, AlertBanner, Modal, Table, Tabs, Pagination, MonthSwitcher
- [x] Empty, loading (skeleton) and error states
- [x] Storybook story for each, with keyboard and contrast checks

### M2 — Auth screens _(after the auth docs pack)_

- **2.1 UI:**
  - [x] Log in page
  - [x] Register page with quick setup (income, currency)
  - [x] Forgot and reset password pages
  - [x] Session via one HttpOnly cookie: `GET /me` on start, go to Log in on 401, protected routes, log out (API clears the cookie)
  - [x] Settings › Profile: list of signed-in devices with "sign out" per device (`/auth/sessions`)
- **2.2 Test:** register → log in → log out; wrong password message; expired session goes back to log in ✅ _(Playwright, `tests/e2e/auth.spec.ts`, desktop and phone, against the mock API; in CI before deploy)_

### M4 — Salary & income

- **4.1 UI:** Settings › Salary & income: mode switch, default amount in USD and/or KHR, payday; income-by-month list (add, edit, delete) ✅ _(`src/features/settings/income/`; component tests in `income.test.tsx` already cover 4.2's three cases against the mock API; 4.2 adds the Playwright run)_
- **4.2 Test:** saving the default; overriding a month; deleting the override ✅ _(Playwright, `tests/e2e/income.spec.ts`, desktop and phone, reloading after each step)_

### M5 — Categories

- **5.1 UI:** Settings › Categories list with spent and budget status; add/edit form (name, colour, budget and its currency); delete with confirm ✅ _(`src/features/settings/categories/`; component tests in `categories.test.tsx`)_
- **5.2 UI:** drag to sort, and an icon per category ✅ _(added 2026-12-30 on request. `SortableCategories.tsx` (@dnd-kit, keyboard included) and `IconField.tsx`; the image goes to `/uploads`, which `worker/uploadsProxy.ts` forwards with the token, and only the filename reaches the API. Tests in `reorder.test.tsx`, `icons.test.tsx` and `tests/worker/uploadsProxy.test.ts`. See decisions.)_
- **5.2 Test:** duplicate name shows the API error; archived category still shows in old reports ✅ _(Playwright, `tests/e2e/categories.spec.ts`, desktop and phone: duplicate name in any case; archive keeps the name, restore brings it back with its spending. "Still shows in old reports" needs the Reports screen and is checked in 8.2)_

### M6 — Spending

- **6.1 UI:**
  - [x] Add spending pop-up: amount with a USD/KHR switch (default from profile), name, category chips (with "Manage" link), date, paid with, note, repeat monthly
  - [x] Live hint: "today after this: $41.00 of $11.29 limit"
  - [x] Edit and delete an item _(`src/features/spending/`; opens from `?add=spending` or `?expense=<id>` on any page; component tests in `spending.test.tsx`)_
- **6.2 Test:** validation messages; item appears on dashboard and report after save ✅ _(Playwright, `tests/e2e/spending.spec.ts`, desktop and phone: the messages; a saved item counts in this month's category figures, survives a reload, edits and deletes. On the dashboard and report screens it is checked in 7.2 and 8.2)_

### M7 — Dashboard

- **7.1 UI:**
  - [x] Summary cards (income, spent, remaining, safe per day) in the selected currency, and month picker
  - [x] "Where your money goes" bars and daily chart with the limit line
  - [x] Overspend banner and recent spending table _(`src/features/dashboard/`; component tests in `dashboard.test.tsx`)_
- **7.2 Test:** numbers match the demo month from the API; an item saved from Add spending appears there (moved from 6.2) ✅ _(Playwright, `tests/e2e/dashboard.spec.ts`, desktop and phone: every figure on the card and each category row equals `GET /dashboard` for the month; a saved item shows in Today and moves the figures at once, and stays after a reload)_

### M8 — Reports

- **8.1 UI:**
  - [x] Month switcher, summary and daily chart in the selected currency
  - [x] By-category table (clicking filters the list) and past 6 months
  - [x] Spending list: search by name, category filters, grouped by day, pagination
  - [x] Export button (downloads the CSV) _(`src/features/reports/`; component tests in `reports.test.tsx`; the mock answers `/reports/history` and `/reports/export`)_
- **8.2 Test:** search "coffee"; filter + totals agree; export downloads; an archived category still names its spending in last month's report (moved from 5.2); an item saved from Add spending appears in the report (moved from 6.2) ✅ _(Playwright, `tests/e2e/reports.spec.ts`, desktop and phone: a "coffee" search lists only the coffee and survives a reload; every category filter's count, total and rows equal `GET /reports/monthly`; Export downloads `salary-tracking-<month>.csv` with the byte-order mark, the header and only the filtered rows, which add up to the category's total; archived Shopping still shows its $30.20 and "New shoes" in last month's report and can be filtered; an item saved from the report shows in the list, Spent and its category at once, and after a reload)_

### M9 — Spending alerts

- **9.1 UI:**
  - [x] Settings › Spending alerts: daily limit auto/custom for each currency, switches, threshold pills, preview _(`src/features/settings/alerts/`; component tests in `alerts.test.tsx`; the mock answers `/alert-settings` and `/alerts/current`)_
  - [x] Dashboard banner driven by `/alerts/current` _(kept on `/dashboard`'s `alerts`, which is the same list from the same evaluator: alerts.md §5 says to use one, not both, and the home screen already has it. A test checks the two lists are equal. See decisions.)_
- **9.2 Test:**
  - [x] Each switch on and off changes the banner _(`tests/e2e/alerts.spec.ts`: each switch off hides its banner on the dashboard, also after a reload, and on brings it back; 50 % adds the threshold banner and 100 % removes it; both switches off leaves no banner)_

### M10 — Profile & app settings

- **10.1 UI:**
  - [x] Settings › Profile & app: name, email, default currency, language, dark mode, change password, log out _(`src/features/settings/SettingsHome.tsx` and `profile/`; the mock answers `PATCH /me` and `PUT /me/password`; tests in `settings.test.tsx`)_
  - [x] **Settings redesign to match docs/design** (found 2026-12-18, owner: do it later): `/settings` becomes the list page from `Settings.png` (profile card with avatar and Edit; MONEY rows with icon, summary and ›; APP rows Currency, Language, Dark mode; ACCOUNT rows Change password and a red Log out). Sub-pages lose the tabs and get the round ‹ back button with the page name as title. Signed-in devices moves behind its own ACCOUNT row. Salary & income drops the extras ("this year and next" line, "This month" tag, row dividers). Desktop uses the same list and sub-pages. _(Done: sub-page titles come from each route's `handle`; Change password and Signed-in devices are their own pages, `/settings/password` and `/settings/devices`.)_
  - [x] The selected currency formatted everywhere ($ 12.50 or ៛ 50,000), never mixed or summed with the other _(checked: every amount goes through `formatMoney` in the one selected currency; the list page's Currency row switches it)_
  - [x] Full Khmer translation; Khmer font check on every screen _(every key has Khmer; every screen screenshotted in Khmer on phone and desktop, no sideways scroll. Chrome and Edge have no Khmer date data, so month, weekday and "days ago" words come from `src/lib/khmer.ts`. See decisions.)_
- **10.2 Test:**
  - [x] Switch language and currency, reload, settings kept _(`tests/e2e/settings.spec.ts`: Khmer kept after a reload and on other screens, dates included, then English back; KHR kept after a reload and the dashboard shows no dollars; dark mode kept after a reload)_

### M11 — Release

- [x] Accessibility pass: keyboard, focus, labels, contrast (4.5:1) _(`tests/e2e/a11y.spec.ts`: axe with WCAG 2.1 AA rules and colour contrast in a real browser on every screen, light, dark and Khmer, phone and desktop; skip link, pop-ups by keyboard with focus returned, every Settings control reachable with Tab and showing a focus ring. Fixed: Remaining card labels 4.41:1 → 4.76:1, unselected Segmented option 4.39:1 → 5.32:1, a "Skip to content" link added)_
- [x] Performance: code-split routes _(every page loads on first visit, the Add spending form when the pop-up opens, libraries in four long-lived files: react, data, forms, i18n. Before: one 716 kB file, 230 kB compressed. Now the dashboard starts with 173 kB compressed, reports 176 kB, Log in 206 kB; each page adds 2–8 kB)_
- [ ] Performance: Lighthouse check on dashboard and reports _(needs the real API: with the mock API a service worker answers and the network slowdown does not apply. Measured so far, production build, Pixel 7, 4× CPU slowdown, slow 4G, empty cache: Log in first paint 1.4 s, largest paint 2.1 s, blocking time 0 ms. To do on the Pages preview once staging is up.)_
- [ ] Playwright full flow on the Pages preview against staging API _(ready: `E2E_BASE_URL=<preview URL> pnpm test:e2e`. Needs a staging account matching the demo (sok@example.com with the demo month's data), because the tests check the demo's figures; `auth.spec.ts` "expired session" uses the mock's `expireSession` and must be skipped there.)_
- [ ] User acceptance test, fix list, production release v1.0 _(owner)_

## 8. Delivery order (UI track)

| Milestone      | UI work                                  | Starts when                                 | Gate                             |
| -------------- | ---------------------------------------- | ------------------------------------------- | -------------------------------- |
| 1 · Foundation | M0, M3 tokens + base components          | Day one                                     | App shell runs on Pages preview  |
| 2 · Accounts   | M3 composite components, M2 auth screens | Auth docs pack delivered                    | A user can register and log in   |
| 3 · Core data  | M4, M5 settings screens, M6 spending     | Income, categories, expenses docs delivered | Spending can be logged in the UI |
| 4 · Insights   | M7 dashboard, M8 reports, M9 alerts      | Dashboard, reports, alerts docs delivered   | Dashboard is live                |
| 5 · Release    | M10 settings + Khmer, M11                | Profile docs delivered                      | v1.0 in production               |

## 9. Working rules

**A slice is done when:**

1. Merged through a reviewed merge request; lint, types and tests pass
2. The screen matches the design in light and dark mode
3. Works at 1440 px and at phone width
4. Keyboard usable, labelled for screen readers
5. Loading, empty and error states handled
6. Text comes from `en.json` / `km.json`, not hard-coded

| Do                                               | Don't                                                     |
| ------------------------------------------------ | --------------------------------------------------------- |
| Build from the API docs pack and generated types | Read API code, or guess fields                            |
| Use the shared components from `components/ui`   | Restyle buttons or inputs one-off per page                |
| Format money and dates with the shared helpers   | Do maths on amounts with floats in components             |
| Keep all server data in TanStack Query           | Copy API data into global state by hand                   |
| Use only open-source packages                    | Add paid UI kits, paid icons or paid analytics            |
| Keep secrets out of the UI                       | Put any Supabase URL or key in the UI                     |
| Let the browser carry the session cookie         | Store tokens in localStorage, sessionStorage or JS memory |
| Stay inside v1 scope                             | Add screens not in the design                             |

## 10. Risks and open questions

| Risk                                           | Effect                 | Plan                                                                                                       |
| ---------------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| API docs late                                  | UI waits               | Start M3 on day one; use MSW mocks from `openapi.json`                                                     |
| Khmer text breaks layouts                      | Cut-off labels         | Check every screen in Khmer before a module is done                                                        |
| Charts slow on big months                      | Laggy reports          | API returns daily totals, not raw items, for charts                                                        |
| Design and API disagree on a field             | Rework                 | Raise it in the docs review before building                                                                |
| Previews on `*.pages.dev` have no `/api` route | Preview cannot sign in | `functions/api` forwards `/api/*` to the staging API; staging `APP_ORIGIN` must accept the preview origins |

**Decisions (2026-12-14)**

- ~~USD and KHR side by side~~ _(replaced 2026-12-18, below)_
- Export: CSV only
- Reports show 6 months of history by default
- Production database: Supabase free plan (API side)

**Decisions (2026-12-18)**

- **One currency at a time.** The UI does not repeat cards, charts or tables for $ and ៛. It shows only the currency the user selected: their profile `defaultCurrency` to start with, changeable from the app. The API still returns one block per currency; the UI picks the selected block. Amounts are never added across currencies. If the selected currency has no block, the screen shows its empty state.
- **Category colours come from the API.** A category's colour is one of the API's twelve hex values (docs/api/categories.md §3), chosen by the user, so it is drawn from the data, not from fixed theme names. The design legend's colours (Food teal, Transport amber …) were sample data; the API's defaults (Food red …) win.
- **Tokens live in `src/styles/tokens.ts`.** Tailwind and the light/dark CSS variables are generated from it; a unit test keeps every text colour pair at 4.5:1 or more in both modes.
- **Auth screens follow the API where the design differs.** Password hint says 12 characters (the API's rule), not 8. No "Continue with Google" (out of scope), no "Remember me" (every session lasts 30 days and slides; there is nothing to remember), no Terms checkbox (no Terms page exists and the API stores no consent; see open questions).
- **Quick setup on Register** sends the chosen currency as `defaultCurrency` and, if an income was typed, saves it with `PUT /income-settings` (fixed, payday 1). If that second call fails the account is still created and signed in; the dashboard asks for income again.
- **`/settings` is the list page from the Settings design** (M10), on phone and desktop. Sub-pages have the round ‹ back button and their name as title; no tabs. Currency and Language open a two-choice pop-up and save at once; Dark mode saves when switched. Edit profile changes the name only: the email is shown with a line saying it cannot change (profile.md §2, §5.7). The timezone is not on any screen in v1 (PLAN 10.1 does not list it; profile.md §3 asks for a confirm if it is ever added).
- **Deployed as a Cloudflare Worker with static assets, not Pages** (2026-12-18): the owner connected the repo as a Worker (Workers Builds runs `npx wrangler deploy`). `wrangler.toml` serves `dist/` with the single-page-app fallback, and `worker/index.ts` forwards `/api/*` to `API_ORIGIN` (`https://salary-tracking.api.vitou.site`), which the Pages Function did before. GitHub Actions now only checks; Cloudflare deploys. Previews use the same API as production until a staging API exists.
- **Khmer dates use the app's own month and weekday words** (`src/lib/khmer.ts`), not the browser's: Chrome and Edge ship without Khmer date data and answer "December" for `km-KH`. Digits stay Western, as in amounts.
- **Change password** asks for the current password, the new one and a confirm; a wrong current password is said on its field; on success the page says this device stays signed in and every other device was logged out (profile.md §4).
- **Salary & income shows the selected currency only.** One amount field for the default and one per month, in the selected currency. Every save reads the setting first and sends the other currency's values back unchanged, because PUT replaces the whole resource. An empty default amount removes only this currency's default. "Use default again" removes only this currency's override for the month (DELETE is used only when no other currency's override is left).
- **Payday label reads "The day your salary arrives",** not the design's "New month starts on this day": the API's `payday` is the day the salary arrives, and reports stay on calendar months.
- **"Income by month" lists this month** (its figure from `GET /income/{month}`, so the UI never decides override-vs-default itself) **and every custom month in this year and next.**
- **Categories show this month's spending from `GET /dashboard`** (`byCategory` of the selected currency): the category list itself has no totals, and the dashboard is the one call whose figures agree with each other. The mock answers `/dashboard` now; alerts in it stay empty until M9.
- **A category's budget is entered in the selected currency.** A budget set in the other currency is named in the row ("$35.00 · budget in KHR"), never compared with this currency's spending, and stays as it is unless the user types a new amount (which replaces it: the API holds one budget per category).
- **Delete says beforehand what will happen:** "This cannot be undone." with a Delete button for an unused category; "used by N items … will be archived" with an Archive button otherwise. Archived categories sit behind "Show archived (N)" with a Restore button each, and a new category whose name an archived one holds offers "Restore <name>" instead of an error (categories.md §4).
- **Add spending keeps a currency switch** ($ USD · ៛ KHR), as planned for 6.1, though the design has none: one purchase is in one currency, and someone paid in dollars still buys things in riel. It starts on the selected currency and shows one amount; nothing else in the app shows both currencies.
- **Edit opens from a link, `?expense=<id>`** (`editSpendingSearch` in `src/layouts/navItems.ts`), the same pop-up with the item filled in, plus Delete with a confirm. The lists that link to it come with the dashboard (M7) and reports (M8).
- **Dates:** today is sent without `spentAt` (the API stamps now); another day is sent as midday in the user's timezone, as the API's repeat job does; moving an item to another day keeps its clock time. Future dates are refused. The live hint shows only for today, from the dashboard's `spentToday` and `dailyLimit` in the chosen currency.
- **"Repeat every month" logs this item and creates a repeat** on the same day of the month (the 29th–31st become the 28th, the API's limit). The API never back-fills a day that has come, so the first automatic one is next month; the switch says which month. Edit does not manage repeats: there is no Repeats screen in this plan (see open questions).
- **Dashboard figures come from `GET /dashboard` alone; the daily chart from `/reports/monthly`.** The design has no daily chart, but 7.1 asks for one, and the dashboard response has no day-by-day series (dashboard.md §10 points to the report). Both read the same monthly summary, and the chart sits in its own card, so the one-call rule still holds for every figure in the summary. M8 reuses the chart.
- **Dashboard layout follows the design:** "Hi, <name> · <day>" over the app name as the page heading, the month picker as a pill (this month and the eleven before it, kept in `?month=`), alert banners, the green "Remaining" card, "Where your money goes", then "Today". Below "Today" sit the daily chart and "Recent spending" (the rest of the month's ten newest), which the design leaves out and 7.1 asks for. On desktop the cards sit in two columns. Every spending row opens the item in the edit pop-up.
- **Alerts are written by the UI** from the API's codes and figures (dashboard.md §5), one banner each, in the selected currency only. Until M9 builds alert settings, the mock applies the API's default settings (both switches on, warn at 80 %).
- **No income in the selected currency** shows "Spent this month" with no bar and a "Set income" link; **nothing at all** in that currency shows an empty state with "Set income" and "Add spending" (dashboard.md §4, §8).
- **Reports layout follows the design:** month switcher (no future months), Income · Spent · Left, "Daily spending" with the average so far and how many of the days so far went over the limit, "By category" against last month, the spending list, then "Past months". On desktop the list and past months sit in the right column. Month, category, search and page live in the address (`?month=&category=&q=&page=`), so Back and bookmarks work.
- **Report figures are the selected currency's block of `GET /reports/monthly`**; the list is `GET /expenses` with the same month and currency. The list's count is `meta.total`; its amount is the report's (the month's spent, or the chosen category's amount), never a page added up. A search has no total in the API, so it shows the count only. A day's heading total is the report's `byDay` when nothing is filtered, otherwise what the filter shows of that day.
- **"vs <last month>"** shows the change in money, "+" in the warning colour when more was spent, in the primary colour when less, and "New" when last month was zero (`changePct: null`, reports.md §2). A category spent only last month stays in the table at $0.00.
- **Category chips** are the active categories plus any archived one with spending in this month, so an archived category's spending can still be filtered.
- **Past months** are the six before the month on screen, newest first. A month before the account was opened is left out unless something was spent in it: the default income applies to every month (reports.md §4), so it would read as "saved" everything. Choosing a month opens it.
- **Export downloads exactly the rows on screen** (month, currency, category and search), with the server's filename from `Content-Disposition`. A refused export (over 10,000 rows) shows a banner. The design has no export button; it sits beside the page title.
- **The dashboard banners keep using `/dashboard`'s `alerts`, not `/alerts/current`** (9.1 asked for the latter). alerts.md §5 says the two return the same list from the same functions and that the home screen should use `/dashboard` rather than call both. The mock serves `/alerts/current` from the dashboard's own evaluator, and a test checks the lists are equal, so switching later is one line.
- **Spending alerts shows the selected currency only.** The custom daily limit is entered in it; a custom limit in the other currency is sent back unchanged (PUT replaces the whole setting). Custom with no figure in any currency is stopped before sending (the API would refuse it, alerts.md §4); an empty amount with a figure in the other currency means "no daily limit in this currency".
- **The preview is live:** the banners the dashboard would show right now if the form were saved, worked out from this month's `/dashboard` figures with the API's three rules, in the same words as the dashboard. It is labelled as a preview; the dashboard itself only shows what the API sends. With nothing to show it says so.
- **The placeholder page is gone:** every screen in §6 now exists.
- **No `openapi.json` yet.** The API docs pack is Markdown plus `.http` files. Until the API publishes `openapi.json`, request and response types are written once in `src/api/types.ts` straight from the docs pack, then replaced by generated types.

**Still open**

- [ ] Who translates and checks the Khmer text?
- [ ] Terms of Use and Privacy Policy: the Register design asks the user to agree to them. Are there pages to link to, and should the API record consent?
- [ ] Monthly repeats: the API can list, pause, change and delete them (`/recurring-expenses`), but no design or plan item shows them. Should Settings get a "Repeats" page, so a repeat set up from Add spending can be stopped?

**Decisions (2026-12-30)**

- **The upload token lives in the Worker, not in the bundle.** Category icons sit on a separate file service, and that service wants a token for **reads** as well as writes: an unauthenticated `GET` of a file answers 401, exactly like an upload. Putting the token in the React bundle would make it readable in devtools, and `<img src>` cannot send a header anyway, so every icon would need a fetch and a blob URL. So `worker/uploadsProxy.ts` handles `/uploads/*` the way `apiProxy.ts` handles `/api/*`: the token is a Worker secret (`wrangler secret put UPLOADS_TOKEN`), and the browser asks its own origin for `/uploads/<name>`, which a plain `<img>` can do. The salary-tracking API is not involved — it stores the filename and nothing else (categories.md §4).
- **An upload is checked before it is forwarded.** The proxy requires the CSRF header and then confirms the session against the API's `/me` with the browser's cookie — not just that a cookie exists, which anyone can send. Without that check the route is an open uploader running on someone else's storage. The size (2 MB) and type (`png jpg jpeg webp avif gif`, never `svg`) are enforced in the Worker as well as in the browser, because the browser's copy is only there to refuse a 3 MB photo instantly rather than after a slow upload.
- **A failing token shows as 502, not 401.** If the service refuses _our_ token, a 401 passed through would read as "log in again" and send the person round a loop they cannot fix. The icon picker also says "Image uploads are not set up for this site yet" for the Worker's 503, rather than "try again".
- **The icon upload goes through `fetch`, not the axios client.** A multipart body is what fetch is for; axios would send it through `XMLHttpRequest`. `errorFromResponse` in `src/api/errors.ts` keeps it the same `ApiError` as every other call, and a dead session still ends the session (`reportSessionExpired`).
- **`iconUrl` from the API is not what goes in `<img src>`.** It points at the file service, which answers 401 without a token. The UI builds its own same-origin path from `category.icon` (`iconSrc` in the categories feature). The API's field stays in the types, with a comment saying why not to use it.
- **A drag is one request, and keyboard-first.** `PUT /categories/order` takes the whole order, so the list cannot end up half-reordered and two drags cannot interleave. `@dnd-kit` gives the handle space-to-lift, arrows-to-move, space-to-drop; its screen-reader announcements are translated like any other string, and the hint under the list says the handle works from the keyboard. Only the handle starts a drag, not the whole row, because the row carries Edit and Delete and a row-wide drag swallows them on touch.
- **The new order is written into the cache before it is sent**, so the row stays where it was dropped, and a failure **refetches** rather than restoring a snapshot — whatever else was in flight, the server's answer is the one thing guaranteed to be the real order. Archived categories are renumbered after the ones shown, which is what the API does with ids it was not given, so sending just the visible list does the obvious thing.
- **`Authorization: Bearer` is the right scheme, confirmed on production** (2026-12-30): with `UPLOADS_TOKEN` set, an authenticated `GET` of a file that does not exist answers 404, where an unauthenticated or wrongly-signed one answers 401. The header name and prefix stay as vars so a change is a config edit, not a deploy.
- **The icon replaces the colour swatch, it does not sit beside it.** A category keeps its colour — charts, budget bars and the dark theme are built on it — and the swatch is what shows when there is no icon, which is the case for the six defaults and anything nobody has set one on.
