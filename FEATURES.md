# Features

Work on one feature at a time, in the order listed. New features discovered during a session
go into Phase 2 (or into Phase 1 only if the goal can't be met without them).

Status: `[ ]` todo · `[~]` in progress · `[x]` done

## Phase 1 — the web app

The goal: a user logs in through gatekeeper and manages their money from the browser with
everything the backend offers today ([docs/mybudget-api.md](docs/mybudget-api.md)): base
currency, accounts, categories, transactions, transfers and settings. Build order suggested by
the backend: login and base currency, accounts, categories, transactions, transfers, settings.

- [x] **Project setup:** Vite + React + TypeScript (strict) on Node 22.22+, dev server on
      exactly port `5173` (`strictPort`); React Router (data mode); oxlint + Prettier; Vitest +
      React Testing Library; `config.ts` reading `VITE_GATEKEEPER_URL`, `VITE_CLIENT_ID` and
      `VITE_API_URL` (`.env.development` with the local values, `.env.test` with fake ones);
      the design tokens in `src/index.css` (from gatekeeper-ui); a placeholder home page and a
      not-found page; `CLAUDE.md`, this file, the API and login contracts in `docs/`,
      `README.md`; `.gitignore`. Scripts `dev`, `build`, `preview`, `lint`, `format`, `test`.
- [x] **Check the registration in gatekeeper (local):** data, no code here: application
      `mybudget` with client `mybudget-web` (redirect `http://localhost:5173/callback`,
      post-logout `http://localhost:5173/`, scopes `openid profile email`) and the owner's
      user granted `USER`, done in gatekeeper-ui if missing. `http://localhost:5173` is already
      in gatekeeper's and the backend's local CORS origins. The production registration goes to
      the README's *Deploy* section.
- [x] **Visual style:** a consistent look for the whole app (starting from gatekeeper-ui's
      tokens), with its own identity where the owner wants it; inflow/outflow colors that are
      never the only signal; contrast and visible focus. Usable on a laptop and a phone-sized
      browser (the mobile app comes later). Done: emerald as the main color (the owner's
      choice), dark theme by default with a saved toggle, lime inflows and red outflows with
      their sign, WCAG AA contrast in both themes, phone and touch sizes; `Icon` (money
      icons), `Badge`, page, list and amount styles copied or added; a temporary style preview
      page at `/` until the accounts list.
- [x] **Login and logout:** copied from gatekeeper-ui: `oidc-client-ts` `UserManager`
      (tokens in memory, silent renew with the refresh token, revoke on logout); `/callback`
      returning to the page the user was on; every other route needs a logged-in user;
      "no access" page when `roles` lacks `USER` (no login loop on `403`); renewal failure →
      logged out; the user's name and logout in the header. Playwright check of login, reload
      and logout against the local gatekeeper. Done with a minimal `AppLayout` (header with
      the app name, the user's name, the theme toggle and logout) and a temporary `ErrorPage`
      (failed callback or gatekeeper unreachable: "Try again", no automatic retry); texts in
      plain English until *API module and errors*; README *Browser checks* (`npm run e2e`).
- [x] **API module and errors:** copied from gatekeeper-ui and adapted: `fetch` wrapper
      (base URL `${VITE_API_URL}/api/v1`, bearer token, `X-Request-Id`, JSON, `ApiError`), an
      `Idempotency-Key` option for creates; `401` → one silent renew and retry, then login;
      `403` → "no access"; translations with `t(key, args)` and a message for every error and
      field code of the API contract; error with "Error id", field errors, the `409` message.
      Done: `runAction`, `formatDateTime`, `ErrorMessage`, `FieldError` and the shared
      `ErrorPage` (403 → "no access"); a test checks the 39 error codes and 5 field codes
      against the contract; every TEMPORARY English text moved to `en.ts` (the style preview
      keeps its sample text).
- [x] **Layout and navigation:** header (app name, user's name, logout, theme toggle),
      navigation between *Accounts*, *Transactions*, *Categories* and *Settings*, not-found
      and error pages, loading and empty states, confirmation dialog, back links, tab titles.
      Copied from gatekeeper-ui. Done: skip link, main navigation with the current section
      marked (own row on phones), loading line; `BackLink` + `backTo`, `ConfirmButton` (with
      the visual style's danger button), `EmptyState`; a TEMPORARY placeholder page per
      section until its own feature. `Pagination`, `SortHeader` and `listParams` wait for
      *Accounts list* (their first use).
- [x] **Base currency (finish signup):** after login, if `GET /configuration` has no
      `baseCurrency`, a page asks for it (picked from `GET /currencies`) before anything else
      and `POST`s it; explains it can't be changed later. Handles
      `configuration.baseCurrencyMissing` from any page by sending the user there. Done: a
      `requireBaseCurrency` router middleware (asks once per session) sends the user to
      `/welcome` (no navigation there); currency names in the browser's language; an
      already-set currency (`configuration.alreadySet`) just goes home; types `Setting` and
      `Currency`.
- [x] **Money formatting:** one shared formatter in `src/money/` for amounts (string in,
      `Intl.NumberFormat` with the string's own decimals, symbol and code when ambiguous, sign
      by `type`, "owed" for credit card debt) and dates (`YYYY-MM-DD` without `new Date()`).
      Unit tests with big amounts and every currency. Done: `formatAmount`,
      `formatFlowAmount`, `formatRate`, `formatDate` (UTC on both ends: the day never shifts),
      `sharesSymbol`; `<Amount>` and `<Balance>`; types `Flow` and `AccountType`; the style
      preview uses them. Page tests compare with the formatter's own output (`asShown`), so
      they pass in any browser language.
- [x] **Accounts list (first screen):** paged table of the user's accounts with their current
      balance (`GET /accounts?active=true&includeProjected=false`): name, type, bank,
      currency, balance in its own currency. Filters `name` and status (open by default),
      a "include planned" choice, sorting and paging in the URL. No totals (not available yet).
      Done: `/` goes to `/accounts`; status badge column; balances with "owed" and the code
      of a shared symbol (from `GET /currencies`); sort by name, type and bank (the backend
      can't sort by the computed balance); `Pagination`, `SortHeader` and `listParams` from
      gatekeeper-ui; the style preview removed. Account names become links with the next
      feature.
- [x] **Account detail, create and edit:** `GET /accounts/{id}`; create (name, currency from
      `GET /currencies`, type, bank); edit (name, type, bank, with version; the currency
      can't change); close / reopen (`PATCH /active`, with confirmation; a closed account's
      transactions are read-only); set the initial balance (an `INITIAL` transaction, once).
- [x] **Categories:** the tree (`GET /categories`, filters `active` and `name` with their
      ancestors); create (root or child; no "add child" at the last level), edit and move
      (`PUT`, not under itself or a descendant), close (warning that its descendants close too)
      and reopen. Handles `category.nameTaken`, `category.maxDepth`, `category.parentCycle`,
      `category.parentInactive`.
- [x] **Transactions list:** paged (`GET /transactions`), newest first; filters account,
      category (with subcategories), uncategorized, type, status, date range, description;
      kept in the URL. Transfers shown as transfers (their two sides linked), statuses as
      badges, amounts with sign and currency. Initial balances never show here: the API leaves
      them out (only the account page asks for its own, with `includeInitial=true`).
- [x] **Create and edit transactions:** create (account, date, description, type, amount,
      exchange rate only when the account isn't in the base currency, open categories,
      status, bank fields) with an `Idempotency-Key` per action; edit from `GET /{id}` (exact
      numbers; a closed category still shown); change status (`PATCH /status`) with one button
      per step of the flow planned → pending → reconciled → pending; delete (permanent, with
      confirmation). Reconciled and transfer transactions not editable here; an initial
      balance editable from its account page (no category, no status change). Done also: an
      "Amount in {base}" help next to the exchange rate (rate ↔ base amount, exact string
      math, never sent: the approved exception in CLAUDE.md); one account's transactions
      (`/accounts/{id}/transactions`: the account fixed as a label, an "Initial balance"
      filter, new transactions in that account only), linked from the account page and from
      each row of the accounts list; saving or deleting returns to the list it came from.
- [x] **Transfers:** create (from and to accounts, date, description, amounts: one field when
      both have the same currency, optional rate, `baseRate` only when neither account is in
      the base currency, status) with an `Idempotency-Key`; edit the amounts (`fromVersion`,
      `toVersion`); delete both sides (with confirmation). Not editable when a side is
      reconciled or an account is closed. Done: `/transfers/new` ("New transfer" on the
      general list and on an account's list, which picks it as the source; the account chosen
      on one side can't be chosen on the other) and `/transfers/{id}` (both sides, the rate,
      edit the amounts, each side's status with the flow buttons, delete); transfer rows and
      the transaction page link to it; saving or deleting returns to the list it came from.
      No base rate: the backend dropped it (mybudget-be *transfer without base rate*); a side
      with `exchangeRate` "0" shows no rate or base amount. With two currencies the form shows
      the rate of the typed amounts, both ways (display only: the second approved exception
      in CLAUDE.md). The optional `rate` check is left out.
- [x] **Amount input mask:** amount inputs show thousands separators and the decimal
      separator while typing, so big amounts are easy to read ("1,250,000.50"), in every form
      with an amount (transactions, initial balance, transfers; also the rate and the "Amount
      in {base}" help). What is sent stays the API's plain string ("1250000.50"), never a JS
      number; this is formatting, not calculation. Caret position, pasting and deleting must
      keep working; the decimals allowed stay the API's limits. Done: comma thousands and a
      point for decimals in every browser (the owner's choice); `decimalMask.ts`
      (`groupDecimal`, `plainDecimal`, `maskInput`) and a shared `DecimalInput` (4 decimals in
      amounts, 6 in rates); the actions and the "changed" checks take the separators out.
- [x] **Settings:** the user's settings (`GET /configuration`): base currency (read only),
      `amountDecimals` (0–4) and `rateDecimals` (0–6, warning that few decimals make small
      rates look like zero), each with an optional description; create (`POST`) or change
      (`PUT`, with version). Done: `/settings` with the base currency (code, name in the
      browser's language, description) and one `DecimalsSettingForm` per decimals setting
      ("Not set: {default}" until saved the first time); the section placeholder page
      removed (Settings was its last use).
- [x] **README and deployment guide:** complete *Deploy* section (build arguments, static
      serving with the `index.html` fallback, HTTPS, CSP with gatekeeper's and the API's
      origins, production registration in gatekeeper, the origin to add to gatekeeper's and
      the backend's CORS); `Dockerfile`, `nginx/default.conf.template`, `.dockerignore` and a
      `compose.yaml` on `127.0.0.1:5173`, copied from gatekeeper-ui. Done: `VITE_API_URL` added
      as a third build argument (the build fails without it) and to the CSP's `connect-src`;
      README *Troubleshooting*. From now on the local container is rebuilt after every
      finished feature.

## Phase 2 — extras

Done after Phase 1, in any order the owner chooses. Several need a backend feature first.

- [x] **Transaction and transfer form improvements** (from using the app): in the transaction
      form the category goes above the description and is searched by typing (the browser's
      suggestion list); a blank description sends the category's name; new transactions and
      transfers start on the last date saved in the browser tab. Every date shown as
      dd/mm/yy (timestamps dd/mm/yy HH:mm). A transfer's date and description can be edited
      (needs the backend's `PUT /transfers/{id}` to accept them, on both sides). Done:
      `CategoryField` (a `datalist`; text that is no category is refused before sending; a
      closed category already chosen still offered), `lastDate.ts` (`sessionStorage`, set
      after a create), `formatDate` rearranges the string itself; the transfer's "Edit
      transfer" section sends the date and description with the amounts (mybudget-be
      *account groups*, which also brought `GET /accounts/groups` to the contract copy).
- [x] **Home page with grouped accounts:** the new page at `/` (the accounts list stays in the
      menu): the accounts grouped by bank or by currency, chosen in the URL, with a total per
      group. Needs a backend endpoint first: the groups with their accounts and totals (by
      currency: in that currency; by bank: in the base currency, which rate is the backend's
      decision; accounts without a bank in their own group). Done with mybudget-be's
      `GET /accounts/groups`: grouped by bank by default, open accounts, "Include planned"
      off by default; each group's total as the backend gives it (≈ in the base currency with
      the rates used, marked incomplete or missing without a rate); each account's balance, its
      ≈ base balance (by bank) and "See" its transactions; "No bank" last. No grand total and
      no "New transaction" button (the owner's choice). "Home" first in the menu, the app name
      links to it.
- [x] **Budgets** (needs the backend's budgets): several budgets with a period and a planned
      amount per category; under / at / over per category for a chosen start date. Done with
      mybudget-be's budgets (the contract copy refreshed, with the recurring and import codes):
      "Budgets" in the menu; a list with name and status filters; a new page and an edit page
      (`/budgets/:id/edit`, the owner's choice) with category lines searched by typing (the
      transactions' search, now shared as `CategorySearchField`), where a category another line
      already covers is not suggested; the budget's page shows its details and its progress for
      a start date in the URL (suggested from the period) with "Include planned", as the backend
      calculates it; close / reopen on the edit page.
- [x] **Recurring transactions** (needs the backend's feature): rules that create planned
      transactions; asking for the exchange rate when one is saved. Done with mybudget-be's
      recurring transactions, in two views (the owner's choice): the due page (`/recurring`,
      "Recurring" in the menu) lists the open rules due until a chosen day (today by default),
      each to save as planned (this time's amount may differ, empty uses the rule's; the rate
      only in another currency; an idempotency key per action) or skip after confirming; the
      rules pages (`/recurring/rules`) list, create and edit them (the account fixed, a warning
      that a new first date restarts the rule), with close / reopen last.
- [x] **Import bank files** (needs the backend's feature). Done with mybudget-be's import:
      "Import a file" on an open account's page and its transactions; choose the format (BAC's
      .xls or the custom CSV, with a template to download) and the file (up to 1 MB), preview it
      (nothing saved), then confirm each row: include it, which recorded transaction it is or
      none (then its description and category), one rate for the file in another currency; all
      or none are saved and the account's transactions say what was created, matched or skipped.
      The API module sends file uploads (`api.upload`).
- [x] **Expenses by category report:** mybudget-be's `GET /reports/expenses-by-category`: a page
      with the category tree for two dates and an optional account, each category's spent amount
      and the total as the backend gives them (never added up here), the "No category" row, and
      a link from each category to its transactions. Done at `/reports/expenses` (Reports in the
      navigation): this month by default, the account filter, "Include planned transactions" and
      "Include closed accounts" (mybudget-be's `includeInactive`; closed accounts are left out
      by default and offered in the account filter only when included).
- [x] **Budget money in** (needs mybudget-be's feature *Budget money in*): budget categories get
      a type (money in or money out); the budget shows planned and actual totals for money in,
      money out and the balance; each category's progress is colored by its type (going over is
      good for money in). The budget pages break against that backend until this is done.
      Done: a Money in / Money out select per category line; the list and the budget page show
      the planned money in, money out and balance; the progress has a Money in and a Money out
      table (each only when the budget has such lines) and the balance below; money in says
      "Below / On / Above plan", with its colors reversed.
- [x] **Budget in several currencies** (needs mybudget-be's feature *Budget in several
      currencies*): each budget category line is planned in its own currency, with an exchange rate
      the user writes (required for another currency than the base one); the totals and the
      progress stay in the base currency, and the progress shows each plan as written.
      Done: each line has a currency and its amount, and for another currency the rate with the
      "amount in the base currency" help (hints as tooltips); a usual rate above the lines fills
      in the lines that change to its currency and can be applied to all of them; the progress
      shows each category's full name and, for another currency, the plan as written (with a
      tooltip); the lines are boxes in a wider form, and the budgets list has an Edit link.
- [x] **Change the status of several transactions at once:** in the transactions lists (all, or
      one account's), select several rows and move them to their next status together (e.g. mark
      a month's pending ones as reconciled after checking the bank statement), with the same flow
      as one transaction (planned → pending → reconciled → pending). Needs a backend batch
      endpoint first (all or nothing, one request, each with its version), rather than one
      `PATCH /status` per row from the browser.
      Done with mybudget-be's `PATCH /transactions/status`: a checkbox per row and "select all on
      this page" (never an initial balance), one button per change the selection allows ("Mark 3 as
      reconciled", "Mark 2 as pending"), the count saved, and errors naming the transaction.
- [x] **Bug: changing a category fails** (found 2026-12-23): picking another category from the
      suggestions on a transaction (or a recurring rule) said "saved" but kept the old one. Done:
      React 19 resets a hidden input to its `defaultValue` on every render, and the pick's first
      change re-rendered the form (turning Save on); the category field now keeps the chosen one
      in state. Tests pick a category in one step on the transaction, rule, budget and import forms.

- [x] **Automatic tests on GitHub and repository page** (`feature/027-github-tests`): GitHub
      runs the tests on every pull request and on every change in `main`, and the repository's
      page says what the project is, because it is part of the owner's portfolio.
      - **Workflow:** `.github/workflows/tests.yml` runs `npm ci`, lint, format check, unit
        tests and build, on every pull request and every push to `main` (no manual runs, no
        schedule). Node 26 only (the active LTS; change it when the LTS changes). Actions on
        major tags (`actions/checkout@v7`, `actions/setup-node@v7`, the latest on 2026-12-29),
        read-only permissions. The Playwright checks in `e2e/` are not included: they need
        gatekeeper and its data running.
      - **Required check:** after the first green run, the owner makes "Tests" a required check
        on `main` in GitHub (Settings → Rules).
      - **README:** the workflow's status badge at the top.
      - **A test to watch:** the slowest one, "creates a budget with several categories, then
        opens its page" (`src/budgets/NewBudgetPage.test.tsx`), takes under 2 seconds, but
        passed its 5-second limit once on an overloaded computer. It stays as it is; if it fails
        at random on GitHub, look there first.
      - **GitHub page:** published with `gh repo edit` once the tests pass on GitHub.
        Description: "Personal finance web app: accounts, transactions, transfers and budgets in
        several currencies. React and TypeScript." Topics: react, typescript, vite,
        react-router, personal-finance, budgeting, openid-connect, vitest, playwright.
      - **Costs:** free while the repository is public and uses the standard machine
        (`ubuntu-latest`). The larger machines are always paid. Don't save files from the tests,
        because the storage can cost money.
- [x] **Portfolio README** (`feature/028-portfolio-readme`): four screenshots with invented data
      (`docs/*.png`), and the backend's new name, `mybudget-be`, in every document. The README's
      link to it was broken, and now goes to GitHub.
- [ ] **Import tests through the page:** Vitest 5.1 can't read a jsdom 31 file into the router's
      request (its error calls it a Vitest bug; jsdom 30 then fails in Node's form parser), so the
      import page's preview is tested on the action and the confirmation on its own. When a
      Vitest release fixes it, test preview → confirm → save through the page.
- [ ] **Category depth limit from the backend:** the UI hides "Add subcategory" at level 4,
      hardcoded (TEMPORARY in `src/categories/tree.ts`): the real limit is a server setting the
      API doesn't expose (only `422 category.maxDepth` carries it). Needs a backend feature first
      (e.g. the limit in `GET /configuration` or a field in the tree); then read it from there.
- [ ] **The other account of a transfer in the lists:** each side of a transfer says where the
      money went or came from ("Transfer to Visa", "Transfer from Savings") instead of only
      "Transfer out" / "Transfer in". A transaction row only has `transferTransactionId`, so it
      needs a backend feature first: the other side's account (id, name) in each
      `TransactionResponse` of a transfer. No extra request per row.
- [ ] **Second language:** a Spanish translation file next to the English one, and a language
      picker (or the browser's language).
- [ ] **Generated API types:** generate the TypeScript types from the backend's OpenAPI
      (`npx openapi-typescript http://localhost:8082/v3/api-docs -o src/api/schema.d.ts`)
      instead of writing them by hand, as the backend suggests. The owner decides.


- [ ] **Change the base currency** (needs the backend's feature).
- [ ] **Mobile app (Capacitor):** needs gatekeeper's mobile login (system browser,
      private-scheme redirect) and its own client.

## Not planned

- A login, signup or "change password" form in this app: those pages are gatekeeper's own.
- Calculations in the frontend (balances, totals, conversions): the backend provides them.
- Keeping tokens in `localStorage` or `sessionStorage` to survive reloads: gatekeeper's session
  already brings the user back without the password.
