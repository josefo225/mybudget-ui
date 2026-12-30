# mybudget-ui

Web app of **mybudget**, the owner's personal budget app (backend: `../mybudget-be`). A user
keeps their accounts (bank, credit card, cash) in several currencies, records transactions and
transfers, organizes them in a category tree and sees each account's balance.

It is a **client of the `mybudget` application in gatekeeper**: it logs in through
gatekeeper's login page (authorization code + PKCE) and calls the mybudget backend's API
(`/api/v1/**`) with the access token. It never shows a login form and never handles a password.

This project follows the owner's frontend playbook, whose reference implementation is
**gatekeeper-ui** (`../../gatekeeper/gatekeeper-ui`, finished): same stack, rules and patterns.
When a feature needs a piece gatekeeper-ui already has (see *Pieces to copy from gatekeeper-ui*),
copy it with its tests and adapt it, instead of writing it again.

## Contracts (read before a feature)

- **[docs/mybudget-api.md](docs/mybudget-api.md):** the backend's contract: endpoints, shapes,
  error codes, money and date rules, domain rules. A copy of `../mybudget-be/FRONTEND.md`;
  when the backend changes, refresh the copy in the same change that uses it.
- **[docs/gatekeeper-login.md](docs/gatekeeper-login.md):** the login (gatekeeper's
  `INTEGRATION.md`, the frontend part).
- This repository never changes the backend or gatekeeper. If the UI needs something the API
  doesn't offer (an endpoint, a field, a setting, a calculated value), stop and tell the owner:
  it becomes a backend feature first.

## Main principles (always apply)

1. **Keep it simple.** Before proposing any solution, check it against this principle first.
   Pick the simplest option that works: no extra layers, no state library, no component
   library or abstraction "for later". If a more complex option seems necessary, explain why
   the simple one is not enough.
2. **Security first, but standard.** Use a certified OIDC library (`oidc-client-ts`) for the
   login; never write the OAuth flow, token handling or crypto by hand. When simplicity and
   security conflict, explain the trade-off and let the owner decide.
3. **The frontend doesn't calculate.** It only displays and sends data; every calculation
   (balances, totals, conversions, budget progress) is the backend's. If a screen needs a
   computed value, the backend provides it. Formatting for display is not calculating. Any
   exception needs the owner's approval.
   **Approved exceptions (the only ones):** in forms with an exchange rate, an "Amount in {base}"
   field next to the rate fills in while typing: rate → base amount (amount × rate) and base
   amount → rate (base ÷ amount). It is input help only: the base amount is never sent (only
   the rate), the backend calculates the real one and the page shows it after saving. The math
   is exact on the strings (`src/money/decimal.ts`, BigInt, half-up to 6 rate decimals and
   `amountDecimals` amount decimals), never JS numbers.
   **Also approved:** in the transfer forms with two currencies, the exchange rate between the
   amounts is shown while typing, both ways (to ÷ from and from ÷ to, 6 decimals, the same
   `decimal.ts`). Display only: it is never sent; the backend calculates the transfer's
   `rate`. Nothing else.
4. **Work by features.** All work is organized as features listed in [FEATURES.md](FEATURES.md).
   - Work on **one feature at a time**.
   - If a new feature is discovered during a session, add it to `FEATURES.md` (Phase 2,
     unless the Phase 1 goal can't be met without it) and to the session's todo list. Do not
     start it until the current one is finished.
   - When a feature is finished, mark it `[x]` in `FEATURES.md` before the user commits.

## Working rules

- **Exceptions to the rules.** When Claude considers it necessary, it can propose an exception to
  any rule in this file, but it always asks the user first, explains why, and waits for the
  answer. No rule can be skipped with only a warning.
- **Only this repository.** Never work in another repository or project than the one the session
  has open: no file changes, no branches, no git. Reading the others and running them locally is
  fine. The only place outside to write in is the workspace guide (next rule).
- **Important decisions are stored in the workspace guide.** When a decision matters for the
  future, add one line to `../../claude/decisions.md` (date, project, decision, why), and keep
  the detail here.
- **Approval before any file change.** Before creating or modifying any file, describe what
  will be done. For several changes, give a numbered task list. Implement only after the user
  approves it. Unrelated or additional changes found along the way need a new approval.
- **Libraries and tools go in the plan.** While planning a feature, look for libraries, packages
  or tools that can help, and propose the useful ones in the plan (what for, and why it is better
  than doing without it). Never propose or add one during the execution: if one turns out to be
  needed, stop and go back to the plan with the user.
- **One branch per feature.** Never work on `main`. Before starting a new feature, check
  whether `main` has changes to pull from `origin`; if it does, ask the user before pulling.
  Then suggest a branch name (`feature/NNN-short-name`, numbered in sequence) and ask the
  user to confirm it. Once confirmed, create the branch from `main` and do all the feature's
  work there.
- **Git responsibilities.** Never commit: commits are the user's responsibility. Pushing and
  creating pull requests are Claude's, only when the user asks:
  - Push only what the user has committed; if there are uncommitted changes, warn before pushing.
  - Never force-push and never push to `main`; only feature branches.
  - Create PRs against `main` with a summary and test plan. Never merge them.
  - When the work of the plan is complete, suggest a short commit message.
  - Repository: `https://github.com/josefo225/mybudget-ui`.
- **Backend work happens in a session opened in the backend's repository** (`../mybudget-be`, or
  gatekeeper's), following **its** CLAUDE.md, never from here. When the UI needs a backend
  change, describe it for the owner (the endpoint, fields, rules and errors), so they can take it
  to that session.
- **Registrations are data, not configuration.** The `mybudget-web` client and the users'
  access are created through gatekeeper's admin UI (gatekeeper-ui), never by editing
  gatekeeper's config or SQL.
- **Deployment notes.** When a feature adds something a deployment needs (an environment
  variable, a redirect URI to register, an origin to allow in gatekeeper's or the backend's
  CORS), add it to the *Deploy* section of [README.md](README.md) in the same change.
- **Versions: LTS or the latest stable.** Tools with an LTS line (Node) use the **active
  LTS**. Libraries without LTS (React, Vite, TypeScript, React Router, …) use the **latest
  stable release** (npm's `latest` tag). Never pre-releases (`alpha`, `beta`, `rc`, `canary`,
  `next`, `experimental`), never deprecated or unmaintained packages. Before adding a package,
  check its version, that it is maintained and that its `engines` accept our Node version.
  `package-lock.json` is committed and installs use `npm ci`. Upgrading a library to a new
  **major** version is its own feature in `FEATURES.md` (read its migration guide first);
  minor and patch updates can go with any feature, with the owner's approval.
- **Keep the local Docker deployment current** (once *README and deployment guide* is done):
  after every finished feature, rebuild and restart the app's container
  (`docker compose up -d --build`), check that it answers on a deep link (`curl` a page path:
  200), and tell the owner it is updated. The container and `npm run dev` share port 5173:
  stop the container (`docker compose stop`) before starting the dev server, and bring it back
  with `--build` once the dev server is stopped and the port is free.
- **Temporary fixes are hardcoded** with a `TEMPORARY:` comment that explains what replaces
  them and when. Environment variables are only for settings that will stay.

## Project decisions

### Stack

- **React 19 + TypeScript 7** (strict mode), built with **Vite 8** (from Vite's `react-ts`
  template). **Node 22.22+** (`package.json` `engines`; the current LTS, 26, is used).
- **Mobile (Capacitor) later:** web first. The mobile app waits until gatekeeper supports its
  login (system browser, private-scheme redirect); don't add Capacitor before that feature.
- **Routing:** React Router 8 in **data mode**: one router created with
  `createBrowserRouter` outside the React tree, rendered with `RouterProvider` (from
  `react-router/dom`). Route objects, not JSX `<Routes>`. Import from `react-router`
  (`react-router-dom` no longer exists).
- **Login:** `oidc-client-ts` (see *Login*), `jwt-decode` only to read the roles for display.
- **API calls:** the browser's `fetch` through one small API module (see *API calls*). No
  axios, no data-fetching or state library unless a feature proves it necessary.
- **Styling:** plain CSS (one global file plus CSS modules where a component needs its own).
  No component library. Colors, spacing and radii are **design tokens** (CSS variables) in
  `src/index.css` (taken from gatekeeper-ui: dark by default, light with
  `data-theme="light"` on `<html>`); modules use the tokens, never raw colors.
- **Icons:** our own, in `src/components/Icon.tsx` (copied from gatekeeper-ui; 24px grid,
  thick round strokes with a soft duotone fill). Fallback `lucide-react` only if asked.
- **Tests:** Vitest + jsdom + React Testing Library (+ `user-event`, `jest-dom`) for unit
  tests; Playwright (its own Chromium) for the login flow in a real browser (added with
  *Login and logout*).
- **Lint:** oxlint with the `react`, `jsx-a11y` and `vitest` plugins. **Format:** Prettier.
- **Deployment:** static files, the same pattern as gatekeeper-ui (see *Deployment pattern*).
- **React Compiler:** not enabled. Reconsider only if the app gets measurably slow.

### General

- **Language:** everything in code is English (names, comments, file names). Texts shown to
  the user come from the translation files (see *Errors and translation*), once the *API
  module and errors* feature adds them.
- **Ports (local):** the web app runs on **exactly `http://localhost:5173`**
  (`strictPort: true`): gatekeeper's redirect URIs and the CORS origins of gatekeeper and the
  backend only accept that address. gatekeeper runs on `8081`, the mybudget backend on `8082`,
  gatekeeper-ui on `5174`.
- **Settings** are Vite environment variables, read in one `src/config.ts` module (it throws a
  clear error if one is missing): `VITE_GATEKEEPER_URL` (gatekeeper's issuer),
  `VITE_CLIENT_ID` (`mybudget-web`) and `VITE_API_URL` (the backend's base URL; the API is
  `${VITE_API_URL}/api/v1`). Local values in `.env.development`, fake ones in `.env.test`;
  production values given at build time (README *Deploy*). Never put a secret in a `VITE_`
  variable: they end up in the browser bundle.
- **Folder layout** by feature, kept flat: `src/auth/`, `src/api/`, `src/i18n/`,
  `src/layout/`, `src/components/` (only shared, generic pieces), and one folder per area:
  `src/accounts/`, `src/transactions/`, `src/transfers/`, `src/categories/`,
  `src/configuration/` (settings and base currency), `src/currencies/`, `src/money/`
  (formatting amounts and dates). A component, its CSS module and its test live side by side.
  `src/routes.tsx` holds every route (the browser router is built from it in `main.tsx`, tests
  use a memory router); `src/test/setup.ts` runs before every test file.

### Login

Follow *Login flow (web apps)* and *React setup* in
[docs/gatekeeper-login.md](docs/gatekeeper-login.md), as gatekeeper-ui does (`src/auth/`):

- One `UserManager` (`oidc-client-ts`): authority = gatekeeper's issuer, client id
  `mybudget-web`, `redirect_uri` `<origin>/callback`, `post_logout_redirect_uri` `<origin>/`,
  scope `openid profile email`, `automaticSilentRenew: true`, `revokeTokensOnSignout: true`.
- **Tokens only in memory** (`InMemoryWebStorage`), never `localStorage` or `sessionStorage`.
  After a page reload, `signinRedirect()` again: gatekeeper's session brings the user back
  without the password.
- **Silent renewal uses the refresh token** (rotated on every use): no iframe, no
  `silent_redirect_uri`. If the renewal fails, the user is logged out (the "logged out" page
  with a login button).
- Every route except `/callback` needs a logged-in user: a router **middleware**
  (`requireLogin`) sends an anonymous visitor to `signinRedirect({ state: path })`. The
  callback returns to that path only after `safeReturnPath` checks it is a path inside the
  app: the state must never become an open redirect.
- **The `USER` role:** the UI checks the access token's `roles` contains `USER` (decoded with
  `jwt-decode`, **only for display**) and otherwise shows "no access" with a logout button.
  The backend enforces it (`403 auth.forbidden`); on a `403` never send the user to log in
  again (it would loop). A user without a grant stays on gatekeeper's "waiting for access"
  page and never comes back to the callback.
- Logout: `signoutRedirect()` (revokes the refresh token, then ends gatekeeper's session).
- The user's name and email come from the ID token (`user.profile`): the backend doesn't have
  them. Send the backend the **access token**, never the ID token.

### API calls

- One `api` module wraps `fetch`: base URL `${VITE_API_URL}/api/v1`, adds
  `Authorization: Bearer <access token>` and an `X-Request-Id` (a `crypto.randomUUID()` per
  request), sends and reads JSON, and turns every error into one `ApiError` (status, `code`,
  `args`, field `errors`, `requestId`).
- On `401`: try `signinSilent()` once and repeat the request, then `signinRedirect()`.
- On `403` (`auth.forbidden`): show "no access".
- **Idempotency:** creating a transaction or a transfer sends an `Idempotency-Key` header with
  a UUID generated **once per user action** (e.g. when the form is shown, kept in a hidden
  field) and reused on every retry of that action; a new action gets a new key. A `409
  conflict.data` on a retry: retry with the **same** key.
- **Updates send back the `version`** they loaded (transfers: `fromVersion` and `toVersion`).
  On `409` (`conflict.version`, `conflict.data`): tell the user the data changed, reload it
  and let them retry.
- Paged lists send `page`, `size` (max 100), `sort` and filters as query parameters and read
  `{ content, page: { size, number, totalElements, totalPages } }`. The category tree,
  `/currencies` and `/configuration` are plain arrays.
- **Base currency first:** after login, if `GET /configuration` has no `baseCurrency`, ask for
  it (from `GET /currencies`) before anything else and `POST` it. It can't be changed yet.
- The UI **doesn't second-guess** the backend's rules: it shows what the API returns and lets
  the API refuse; it may disable or hide an action the API will surely refuse, as a
  convenience (e.g. editing a `RECONCILED` transaction, "add child" at the last category
  level).

### Money and dates

From *Money and dates* in [docs/mybudget-api.md](docs/mybudget-api.md):

- Money and rates are **strings** in plain notation (`"1000.5000"`), sent and received as
  strings, **never** turned into a JS number (`Number`, `parseFloat`), not even to format.
- Format with `Intl.NumberFormat` given the string itself (`as Intl.StringNumericLiteral`)
  and as many decimals as the string has; the backend already rounded (`amountDecimals`,
  `rateDecimals`): never round again. One shared formatter in `src/money/`.
- Show the currency `symbol` next to amounts, and the code where the symbol is ambiguous
  (USD and MXN are both `$`).
- Transaction `amount` is always positive; `type` (`INFLOW` / `OUTFLOW`) decides the sign and
  color shown. Credit card balances below zero are shown as "owed".
- **Edit forms load the resource with its own `GET /{id}`** (exact numbers), never from a
  list row (rounded).
- A transaction's `date` is `YYYY-MM-DD` with no time zone: never pass it through
  `new Date()`. Timestamps (`createdAt`, `updatedAt`) are UTC: show them in the browser's
  time zone.
- Currencies come from `GET /currencies`; never hardcode the list.

### Errors and translation

- The backend writes English only; **the UI translates every message by its `code`**
  (`account.notFound`, `transfer.amountsDiffer`, field codes `NotBlank`, `Size`, `Digits`
  with `args`), never by parsing `detail`. `detail` is only a fallback for an unknown code
  (also logged to the console with the code).
- Translations: one plain TypeScript object per language in `src/i18n/` (key → message with
  `{arg}` placeholders) and one small `t(key, args)` function. No i18n library. Every error
  code in the API contract's table has a message.
- Field errors (`request.validation`) are shown next to their field.
- Every error message shown includes the **request id** ("Error id: …") for support.
- User data (account, category names, descriptions, bank names) is never translated. Currency
  names may be shown in the user's language with `Intl.DisplayNames`; the API's `name` is the
  fallback.

### Security rules

- Never log tokens or the `Authorization` header (not even with `console.debug`).
- Render user data only through React's escaping; never `dangerouslySetInnerHTML`.
- Permanent deletes (transactions, transfers) always ask for confirmation first.

## React best practices

The same as gatekeeper-ui's (based on the official React docs, React Router's data mode and
Testing Library's guidance). The linter enforces part of it; the rest is reviewed by hand.

### Components

- **Function components only**, one exported component per file, file named after it in
  PascalCase (`AccountList.tsx`); hooks in `useSomething.ts`. Named exports, no default exports.
- **Components and hooks are pure:** no side effects while rendering (no API calls, no
  `Math.random()` or `Date.now()` that changes the output, no writing outside the component).
- **Never mutate** props, state, or anything passed to JSX (`{ ...account, name }`, `map`,
  `filter`, `toSorted`, `toSpliced`).
- **Rules of Hooks:** only at the top level of a component or custom hook. Never call a
  component as a function.
- **Props:** typed with `type AccountRowProps = { ... }` next to the component; no `React.FC`.
- **Keys:** stable ids from the data (`account.id`, `currency.code`), never the array index
  for lists that can change.
- **Small and focused:** split a component when it does two things. Extract a shared component
  only at its second real use.
- `StrictMode` stays on.

### State

- **The least state possible:** compute what can be computed from props or other state
  (display only: never money math, see *Main principles*).
- **One `status`** instead of several booleans (`'idle' | 'saving' | 'saved' | 'error'`).
- **Store ids, not copies** of objects that live elsewhere; keep state flat.
- **Keep state where it's used.** **Context only for app-wide values** (the logged-in user,
  the `UserManager`, maybe the base currency), never as a general store.
- **The URL is state:** list filters, sorting and paging live in the query string
  (`useSearchParams`).
- **Reset a component's state** with a `key`, not with an effect.

### Effects

- **Effects are an escape hatch** to synchronize with something outside React. Derived data →
  compute while rendering; user actions → event handlers; external stores →
  `useSyncExternalStore`.
- Every effect that subscribes, starts a timer or a request **returns a cleanup**.
- Dependency arrays are complete (`react/exhaustive-deps` is an error): never silence it.

### Data loading and saving

- **Route `loader`s load a page's data** and **route `action`s save it**, not `useEffect` +
  `fetch`. Loaders and actions call the `api` module.
- Pending state from the router (`useNavigation`, `useFetcher().state`): **disable submit
  buttons while saving** (no double submits; important with idempotency keys).
- Forms use the router's `<Form method="post">` (or `fetcher.Form` for actions that stay on
  the page, like changing a transaction's status in a table row) and read `FormData` in the
  action.
- Errors a page can't handle (404, 500) go to the route's `errorElement`; errors the user can
  fix (validation, 409, 422) are returned by the action and shown in the form.
- **The pattern every page follows** (as in gatekeeper-ui):
  - Loaders call `api.get<T>(path, { query, signal: request.signal })` and return the data; an
    `ApiError` they throw goes to the route's `errorElement` (`ErrorPage`).
  - Actions wrap the call in `runAction`, which returns `{ status: 'saved', data }` or
    `{ status: 'error', error }` for errors the user can act on (`0` unreachable, `400`,
    `409`, `422`) and throws the rest to the `errorElement`.
  - The form reads `useActionData<ActionResult<T>>()`: `<ErrorMessage error={…} />` and
    `<FieldError id=… error={error.fieldErrors.name} />` next to each input (with
    `aria-describedby` and `aria-invalid`).
- **Messages after a redirect go in the URL** (`/accounts/{id}?created`), shown in an
  `<output>`. No flash state.
- **List filters:** a `<search>` with a GET `<Form>`; a `<select>` submits as soon as it
  changes, text filters wait for the Search button; the default value is left out of the URL;
  changing a filter goes back to page 1.
- **Save is enabled only after a change:** compare the form's values with the loaded ones as a
  string key (`JSON.stringify`), because revalidation gives new objects.

### Performance

- **No `useMemo`, `useCallback` or `memo` by default.** Only for a problem measured with the
  React DevTools Profiler, with a comment saying why.
- Split code per route (`lazy`) only if the bundle gets big.

### TypeScript

- `strict` stays on. **No `any`:** use `unknown` and narrow it. No `as` casts or `!` to
  silence errors, except `document.getElementById('root')!` and
  `amount as Intl.StringNumericLiteral` for formatting money strings.
- API types (`Account`, `Transaction`, `Transfer`, `Category`, `Currency`, `Setting`,
  `Page<T>`, `ProblemDetails`) are written by hand from the API contract, in the feature
  folder that owns them (`accounts/types.ts`), matching the JSON exactly (camelCase, money as
  `string`, dates as ISO strings). (The backend suggests generating them with
  `openapi-typescript`; that is a Phase 2 option in FEATURES.md.)
- Fixed value sets as union types (`'BANK' | 'CREDIT_CARD' | 'CASH'`), not `enum`
  (`erasableSyntaxOnly` is on). `import type` for types only (`verbatimModuleSyntax`).

### Forms

- Native elements: every input has a `<label>` and a `name`; the right `type`. Amounts are
  `type="text"` with `inputMode="decimal"` (never `type="number"`: it turns the value into a
  float and depends on the locale), sent as typed.
- Simple checks with HTML attributes that match the API's limits (`maxLength` 120 for names,
  255 for descriptions); **the API is the authority** and its field errors are always shown.
- After a successful save, show a short confirmation and move the focus sensibly.

### Accessibility

- Semantic HTML: `<button>` for actions, `<Link>` for navigation, `<table>` for tabular data,
  one `<h1>` per page and headings in order, `<main>`/`<nav>`/`<header>` landmarks.
- Confirmation dialogs use the native `<dialog>` element.
- The focus is always visible; nothing works only with the mouse; **color is never the only
  signal** (an outflow is written with its sign or label, not only shown in red).
- The `jsx-a11y` lint rules stay on.

### Page standards

- **Every page below a list** starts with a `BackLink` ("← Back to …") that keeps the list's
  filters, sorting and page (`backState(location)`).
- **Every page names the browser tab** with React's `<title>` and `pageTitle(...)`
  ("Savings · Accounts · mybudget").
- **Shared page styles** in `src/components/Page.module.css`: each section of a detail page is
  a `card` with an icon in its `<h2>`; risky actions (close, delete) go last in a `dangerZone`,
  each behind a `ConfirmButton` that says what will happen. Statuses are a `Badge` whose text
  says the status.
- **Icons are decorative:** `aria-hidden`, always next to text that says the same thing.
- **Order of a detail page:** back link, `<h1>` (with "(closed)" next to the name), the
  redirect message, the details (`<dl>`), the edit sections, related lists, the risky actions
  last.
- **"New …" links** look like the primary button, next to the heading of their list; hidden
  when the API would refuse (e.g. a closed account).

### Testing

- Unit tests (Vitest + React Testing Library) for every module with logic: the API module,
  error translation, money formatting, loaders and actions, forms and pages (with `fetch`
  mocked; no real backend). Components with no logic don't need their own test.
- **Test what the user sees and does**: query by role first, then label, then text;
  `getByTestId` only when nothing else works. `userEvent.setup()` for interactions;
  `findBy…` for async; `queryBy…` to check absence.
- Mock at the network boundary (`fetch`). Pages under test are rendered in a memory router
  (`createMemoryRouter`) with their real loaders and actions. No snapshot tests.
- **Test setup** (`src/test/setup.ts`): Vitest globals are off, so it calls `cleanup()` itself
  and restores mocks; with the login it also logs the user out between tests, and it adds
  `showModal()`/`close()` to jsdom's `<dialog>` (as gatekeeper-ui's does).
- **Browser checks** (Playwright, its own Chromium with no profile, never the owner's browser)
  for login, logout and the main flows, against the locally running gatekeeper and backend.
  Credentials only from environment variables (`E2E_USER_EMAIL`, `E2E_USER_PASSWORD`), traces
  off, `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost`. The owner runs
  `npm run e2e`.

## Pitfalls already hit (in gatekeeper-ui)

Check for them before debugging from scratch.

- **A fetcher's result disappears after saving:** a `useFetcher({ key })` in a component that
  gets a new `key` (or unmounts) loses its `data`. Key only the inner form.
- **"Changed" state comes back after an error:** revalidation replaces the loaded objects;
  compare a string key of the values instead.
- **A heading's accessible name is missing a space:** render the space outside the span:
  `{name}{' '}<span>(closed)</span>`.
- **A label is found twice:** a section heading with the same text as a field's label makes
  queries ambiguous. Name the section by what it does ("Rename").
- **Styles leaking between pages:** a plain element selector in a CSS module is global. Use
  classes in modules; element styles belong in `index.css`.
- **Flaky page tests:** after a navigation, wrap DOM checks in `await vi.waitFor(() => …)` (or
  use `findBy…`). Run the suite several times after adding such tests.
- **Tests break when a page loads one more thing:** the `fetch` mock answers only the paths it
  knows; add the new endpoint to every test of that page.
- **The same text twice in the DOM:** a closed `<dialog>` still holds its text.
- **A Docker build that should fail passes:** chain `RUN` checks with `&&`, not `;`.
- **oxlint `consistent-function-scoping`:** a function inside a component that uses nothing
  from it must move to module level.
- **Intermittent "Vitest failed to find the current suite"** on the first run after many file
  changes; the next run passes (suspects: `node_modules/.vite` caches, an orphaned dev server).

## Pieces to copy from gatekeeper-ui

From `../../gatekeeper/gatekeeper-ui/`, with their tests, in the feature that needs them
(run lint, tests and build right after):

- **Login and logout:** `src/auth/` (`userManager.ts`, `requireLogin` and `/callback` in
  `authRoutes.ts`, `useAuthUser`, `LoggedOutPage`, `LogoutButton`; `NotAdminPage` becomes a
  "no access" page checking `USER`), `src/test/auth.ts`, `playwright.config.ts` and
  `e2e/login.spec.ts` (port 5173). Add `oidc-client-ts`, `jwt-decode` and `@playwright/test`.
- **API module and errors:** `src/api/` (`api.ts`, `ApiError`, `runAction`, `types.ts`) with
  `VITE_API_URL` and the `Idempotency-Key` option; `src/i18n/` (`t`, `errors.ts`,
  `formatDateTime`, `en.ts` with mybudget's error codes); `src/test/api.ts`;
  `src/components/ErrorMessage`, `FieldError`.
- **Layout and navigation:** `src/layout/` (`AppLayout` with skip link, header and loading
  line, `ErrorPage`, `NotFoundPage`, `pageTitle`, `theme.ts`, `useTheme`, `ThemeToggle`);
  `src/components/` (`Icon`, `Badge`, `Page.module.css`, `BackLink` + `backTo`,
  `ConfirmButton`, `EmptyState`, `Pagination`, `SortHeader`, `listParams`,
  `ListPage.module.css`).
- **Deployment:** `Dockerfile` (add `VITE_API_URL`), `nginx/default.conf.template` (add the
  backend's origin to `connect-src`), `.dockerignore`, `compose.yaml` (port 5173).

## Deployment pattern

The same as gatekeeper-ui's (its files are the reference):

- **Static files only**, built with the settings as **build arguments** (`VITE_*`); the build
  fails if one is missing, and `config.ts` also stops the app at startup.
- **`Dockerfile`, two stages:** `node:<LTS>-alpine` runs `npm ci` and `npm run build`; then
  `nginxinc/nginx-unprivileged:stable-alpine` (non-root, port 8080) serves `dist/`.
- **`nginx/default.conf.template`:** SPA fallback to `index.html`; `index.html` `no-cache`,
  `assets/*` cached a year; security headers in every `location`: CSP (`default-src 'self'`,
  `connect-src 'self' <gatekeeper> <mybudget API>`, `img-src 'self' data:`,
  `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`),
  `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`,
  `Permissions-Policy`. No inline scripts or styles.
- **`compose.yaml`:** runs the image on `127.0.0.1:5173` (the same address as the dev server,
  so the registration and CORS work unchanged).
- **HTTPS** is the host's or reverse proxy's job.

## Local tooling (Windows)

- **Stopping the dev server** leaves a `node` process holding the port. After stopping it,
  check `Get-NetTCPConnection -LocalPort 5173 -State Listen`, `Stop-Process` its owner and
  confirm the port is free. Check the port is free before starting too. Claude starts and
  stops the dev server for the owner's browser checks.
- **Running the backend locally:** `docker compose up -d --build` in
  `../../gatekeeper/gatekeeper-be`, then in `../mybudget-be` (API on `http://localhost:8082`,
  Swagger UI at `/swagger-ui.html`).
- **PR descriptions:** `gh pr create --body-file <file>` (multi-line `--body` breaks in
  PowerShell).
- **No Python** on this machine: helper scripts in Node (`.mjs` in
  `C:\Users\josef\Downloads\claude\`, never in the repository).

## Finishing a feature

1. `npm run lint`, `npm run test` and `npm run build` pass.
2. Run the app (`npm run dev`) against the local gatekeeper and backend and check the feature
   in the browser, including the error cases (validation, 409, 422, 403). Delete any test
   data afterwards.
3. Update [README.md](README.md) (*Deploy*) if the feature adds a setting or a registration.
4. Mark the feature `[x]` in [FEATURES.md](FEATURES.md).
5. Once the deployment exists: update the local Docker deployment and tell the owner.
