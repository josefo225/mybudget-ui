# mybudget-ui

The web app of **mybudget**, a personal budget app: accounts in several currencies, their
balances, transactions, transfers and a category tree. The data and every calculation live in
the mybudget backend ([be-mybudget](../be-mybudget)); users log in through **gatekeeper**, the
identity service shared by the owner's apps.

- [FEATURES.md](FEATURES.md): what is done and what comes next.
- [CLAUDE.md](CLAUDE.md): the project's decisions, working rules and React best practices.
- [docs/mybudget-api.md](docs/mybudget-api.md): the backend's API contract (endpoints, shapes,
  error codes, money rules).
- [docs/gatekeeper-login.md](docs/gatekeeper-login.md): how the login works.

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
   `../../gatekeeper/gatekeeper-be`, then in `../be-mybudget`. The API answers on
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

The rest of this section (build, serving, HTTPS, Docker) comes with the *README and deployment
guide* feature (see FEATURES.md).

### Registration in gatekeeper

Each environment has its own registration, made as data in gatekeeper's admin UI
(gatekeeper-ui), never in gatekeeper's configuration or SQL.

**Local** (already done): application `mybudget`, client `mybudget-web` with redirect URI
`http://localhost:5173/callback`, post-logout redirect URI `http://localhost:5173/` and scopes
`openid profile email`. Each user who signed up gets access to `mybudget` with the role `USER`.
`http://localhost:5173` is in gatekeeper's and the backend's local CORS origins.

**Production**, with the app served at `https://<app-host>`:

1. In gatekeeper-ui, on the `mybudget` application (create it with code `mybudget` if the
   environment doesn't have it), register the client `mybudget-web`:
   - redirect URI `https://<app-host>/callback`
   - post-logout redirect URI `https://<app-host>/`
   - scopes `openid`, `profile`, `email`

   The URIs must match the app's address exactly (scheme, host, port, path).
2. Add `https://<app-host>` (the origin, without a path or trailing slash) to gatekeeper's
   allowed CORS origins (`GATEKEEPER_CORS_ALLOWEDORIGINS`) and to the mybudget backend's CORS
   origins, so the browser can call gatekeeper's token endpoint and the API.
3. Grant each user access to `mybudget` with the role `USER`.
4. Build the app with `VITE_CLIENT_ID=mybudget-web` and gatekeeper's production issuer as
   `VITE_GATEKEEPER_URL` (see *Settings*).
