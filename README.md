# mybudget-ui

[![Tests](https://github.com/josefo225/mybudget-ui/actions/workflows/tests.yml/badge.svg)](https://github.com/josefo225/mybudget-ui/actions/workflows/tests.yml)

The web app of **mybudget**, a personal budget app: accounts in several currencies, their
balances, transactions, transfers and a category tree. The data and every calculation live in
the mybudget backend ([mybudget-be](https://github.com/josefo225/mybudget-be)); users log in through **gatekeeper**, the
identity service shared by the owner's apps.

- [FEATURES.md](FEATURES.md): what is done and what comes next.
- [CLAUDE.md](CLAUDE.md): the project's decisions, working rules and React best practices.
- [docs/mybudget-api.md](docs/mybudget-api.md): the backend's API contract (endpoints, shapes,
  error codes, money rules).
- [docs/gatekeeper-login.md](docs/gatekeeper-login.md): how the login works.

## Screenshots

With invented data.

**Accounts**, grouped by bank or currency, with their totals in the user's currency:

![Home page: accounts grouped by bank](docs/home.png)

**Transactions**, with filters, transfers and planned ones:

![Transactions page: filters and list](docs/transactions.png)

**Budget progress**, planned against actual for each category:

![Budget page: money in and money out by category](docs/budget.png)

**Expenses by category**, between two dates:

![Report page: expenses by category](docs/expenses.png)

## How it works

```
 Browser (this app, static files)            gatekeeper (:8081)          mybudget backend (:8082)
 ───────────────────────────────            ──────────────────          ────────────────────────
 1. not logged in ── redirect ────────────▶ login page (code + PKCE)
 2. /callback ◀──── code ────────────────── 
    exchanges the code for tokens ────────▶ /oauth2/token
 3. pages call the API with the access token ─────────────────────────▶ /api/v1/** (role USER)
```

- **Login:** a public OAuth2 client (`mybudget-web`) of gatekeeper's `mybudget` application,
  with `oidc-client-ts` (authorization code + PKCE, silent renewal with the refresh token,
  revocation at logout). Tokens live only in memory.
- **No calculations here:** balances and every computed value come from the backend; money
  travels as strings and is only formatted for display.

## Stack

| What | Choice |
|---|---|
| Language and UI | React 19 + TypeScript (strict), built with Vite |
| Routing and data | React Router (data mode): route `loader`s load data, `action`s save it |
| Login | `oidc-client-ts` |
| API | the browser's `fetch`, through one small module |
| Styling | plain CSS: design tokens in `src/index.css` plus CSS modules |
| Tests | Vitest + React Testing Library (unit), Playwright (browser checks) |
| Lint and format | oxlint, Prettier |
| Deployment | static files (a Docker image with nginx, see *Deploy*) |

## Run locally

Needs Node 22.22 or later (the active LTS is recommended) and Docker.

1. Start gatekeeper and the backend: `docker compose up -d --build` in
   `../../gatekeeper/gatekeeper-be`, then in `../mybudget-be`. The API answers on
   `http://localhost:8082`.
2. Once: sign up on gatekeeper's page, then an admin grants the user access to `mybudget`
   with the role `USER` (in gatekeeper-ui).
3. Install and start the app:

   ```sh
   npm ci
   npm run dev
   ```

   It runs on **exactly `http://localhost:5173`**: gatekeeper's login and both CORS settings
   only accept that address, so the dev server fails instead of moving to another port when
   5173 is busy.

## Settings

Vite environment variables, read by `src/config.ts` (the app stops with a clear error if one
is missing). They end up in the browser bundle: never put a secret in them.

| Variable | Local value (`.env.development`) | What |
|---|---|---|
| `VITE_GATEKEEPER_URL` | `http://localhost:8081` | gatekeeper's issuer URL |
| `VITE_CLIENT_ID` | `mybudget-web` | this app's client id in gatekeeper |
| `VITE_API_URL` | `http://localhost:8082` | the mybudget backend (the API is under `/api/v1`) |

The unit tests use the fake values in `.env.test`.

## Checks

```sh
npm run lint          # oxlint
npm run format:check  # Prettier (npm run format to fix)
npm run test          # Vitest
npm run build         # type check and production build into dist/
```

## Browser checks

`npm run e2e` runs the Playwright checks in `e2e/` (login, reload without the password,
logout) in Playwright's own Chromium, against the local gatekeeper and backend. It starts the
dev server if it isn't running. It needs a local account with the `USER` role in mybudget, given
only in the environment (never in a file):

```powershell
$env:E2E_USER_EMAIL = 'you@example.com'; $env:E2E_USER_PASSWORD = '…'; npm run e2e
```

Once per machine: `npx playwright install chromium`.

## Deploy

Every step and setting a deployment needs. Later features add to it here.

The app is **static files** (HTML, JS, CSS) with no server code. Any static host works if it
meets the requirements below. The repository includes a Docker image (nginx) that does.

In the examples, `<app-host>` is where the app is served, `<gatekeeper-host>` is gatekeeper's
issuer and `<api-host>` is the mybudget backend.

### 1. Register the app in gatekeeper

Each environment has its own registration, made as data in gatekeeper's admin UI
(gatekeeper-ui), never in gatekeeper's configuration or SQL.

1. In gatekeeper-ui, open the `mybudget` application. If the environment doesn't have it,
   create it with code `mybudget`. Then register the client `mybudget-web`:
   - redirect URI `https://<app-host>/callback`
   - post-logout redirect URI `https://<app-host>/`
   - scopes `openid`, `profile`, `email`

   The URIs must match the app's address exactly (scheme, host, port, path).
2. Add `https://<app-host>` to two CORS settings. Use the origin only, without a path or a
   trailing slash. The browser calls gatekeeper's token endpoint and the API directly, so both
   need it:
   - gatekeeper's allowed origins (`GATEKEEPER_CORS_ALLOWEDORIGINS`, comma separated);
   - the mybudget backend's CORS origins.
3. Grant each user access to `mybudget` with the role `USER`.

**Locally** this is already done:
- the same client is registered with `http://localhost:5173/callback` and
  `http://localhost:5173/`;
- `http://localhost:5173` is in gatekeeper's and the backend's local CORS origins;
- each user who signed up gets the role `USER`.

### 2. Build

The three settings (see *Settings*) are read **at build time** and baked into the bundle, so
each environment has its own build:

```bash
npm ci
VITE_GATEKEEPER_URL=https://<gatekeeper-host> VITE_CLIENT_ID=mybudget-web \
  VITE_API_URL=https://<api-host> npm run build
# PowerShell: $env:VITE_GATEKEEPER_URL = '...'; $env:VITE_CLIENT_ID = '...'; $env:VITE_API_URL = '...'; npm run build
```

The result is in `dist/`: `index.html`, `favicon.svg` and `assets/`. The file names in
`assets/` include a content hash.

### 3. Serve it

Whatever serves `dist/` must:

- **Fall back to `index.html`** for every path that is not a file (`/transactions/42`,
  `/callback`). The routes exist only in the browser.
- **Cache the files correctly:**
  - `index.html` with `Cache-Control: no-cache`, so a new deployment is picked up at the next
    load;
  - `assets/*` for a year (`public, max-age=31536000, immutable`).
- **Send the security headers.** Above all, this Content-Security-Policy, with gatekeeper's
  and the backend's URLs:
  ```
  default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:;
  font-src 'self'; connect-src 'self' https://<gatekeeper-host> https://<api-host>;
  object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
  ```
  Also `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer` and
  `X-Frame-Options: DENY`. The login itself is a full-page redirect to gatekeeper, so it needs
  nothing more. `connect-src` allows the token and revocation calls to gatekeeper and the API
  calls to the backend.
- **Use HTTPS only.** The host or the reverse proxy in front of it:
  - terminates TLS;
  - redirects HTTP to HTTPS;
  - sends `Strict-Transport-Security: max-age=31536000`.

  The redirect URIs registered in gatekeeper use `https://`.

[nginx/default.conf.template](nginx/default.conf.template) does all of this except TLS. It is
the reference for any other server.

### 4. Docker image

The [Dockerfile](Dockerfile):
- builds the app with Node;
- serves `dist/` with the config above, using nginx's official unprivileged image (not root,
  port **8080**);
- takes the settings as build arguments, and the build fails if one is missing.

```bash
docker build \
  --build-arg VITE_GATEKEEPER_URL=https://<gatekeeper-host> \
  --build-arg VITE_CLIENT_ID=mybudget-web \
  --build-arg VITE_API_URL=https://<api-host> \
  -t mybudget-ui .
docker run -d -p 127.0.0.1:8080:8080 mybudget-ui   # behind the HTTPS reverse proxy
```

`VITE_GATEKEEPER_URL` and `VITE_API_URL` also go into the CSP's `connect-src`, so each is set
in one place.
- To update, build a new image and replace the container.
- To roll back, run the previous image.

### 5. Try the production image locally

[compose.yaml](compose.yaml) builds the image with the local settings and serves it on
`http://localhost:5173`, against the local gatekeeper and backend. It uses the same port as the
dev server, so the local registration and CORS origins work unchanged. Stop `npm run dev`
first.

```bash
docker compose up -d --build   # http://localhost:5173
docker compose stop            # free the port for npm run dev
docker compose down            # stop and remove the container
```

### 6. After the first deployment

Log in, open an account and a transaction, and save something. Then check the browser console
shows no CSP errors.

## Troubleshooting

- **`Port 5173 is already in use`:** the compose container or another dev server is running.
  Stop it (`docker compose stop`), or find the process listening on 5173.
- **gatekeeper says the redirect URI is invalid:** the client's registered redirect URIs don't
  match `<origin>/callback` exactly (scheme, host, port).
- **Login works but the token or API calls fail with a CORS error:** the app's origin is
  missing from gatekeeper's allowed origins (`GATEKEEPER_CORS_ALLOWEDORIGINS`) or from the
  backend's CORS origins.
- **API calls are blocked with a CSP error in the console:** the image was built with another
  `VITE_API_URL` or `VITE_GATEKEEPER_URL`. Rebuild it with the right one.
- **"No access":** the account has no `USER` role in the `mybudget` application. An admin
  grants it in gatekeeper-ui.
- **Logged out after gatekeeper restarts locally:** its `local` profile generates a new signing
  key at each start, so the old tokens stop working. Log in again.
