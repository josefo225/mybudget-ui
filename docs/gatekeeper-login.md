# gatekeeper — login guide for this app

How mybudget-ui logs in through **gatekeeper**, the identity service shared by all the owner's
apps (`../../gatekeeper/gatekeeper-be`, `http://localhost:8081` locally). Taken from
gatekeeper's `INTEGRATION.md` on 2026-12-20, keeping only what a frontend needs (the Spring
resource server and the admin API are left out); **gatekeeper's file is the source of truth**.
The reference implementation of everything here is `../../gatekeeper/gatekeeper-ui`.

For mybudget: application `mybudget`, client `mybudget-web`, role `USER`, web origin
`http://localhost:5173` (already in gatekeeper's local CORS origins).

## Checklist for a new app

1. **gatekeeper (an admin, from Postman or the admin UI):** create the application, register
   its web client, grant users access (see *Registering an app*). Ask for the web origin to be
   added to `gatekeeper.cors.allowed-origins` (a deployment setting).
2. **Backend:** an OAuth2 resource server with gatekeeper as issuer and your application code
   as audience; the user id is the token's `sub`, roles come from `roles` (see *Validating
   tokens in a Spring resource server*). No user table, no passwords. Its own CORS must allow
   the frontend's origin with the `Authorization` header.
3. **Frontend:** log in with `oidc-client-ts` (authorization code + PKCE), send the access token
   to your backend, refresh it with the refresh token, revoke it at logout (see *Login flow*).
4. **Errors:** translate gatekeeper's API errors by `code`; handle the OAuth2 errors of the
   token endpoint (see *OAuth2 errors in apps*).

## Basics

- **Issuer URL (local):** `http://localhost:8081`. Apps configure it as their issuer; it must be
  the exact URL apps and browsers use.
- **gatekeeper API:** `http://localhost:8081/api/v1/...` (JSON). The OAuth2/OIDC endpoints
  (`/oauth2/*`, `/.well-known/*`, `/userinfo`) keep their standard paths and error format.
- **Request id:** every response has an `X-Request-Id` header. A client may send its own
  (up to 64 characters of `A-Z a-z 0-9 . _ -`); otherwise gatekeeper generates a UUID. Show it
  with an error as a reference for support: it finds the request in the server logs.
- **Monitoring** runs on its own port (`8091` locally) and is never public.

## Accounts

- **Users sign up and log in on gatekeeper's own pages** (`/signup`, `/login`). Apps never
  show a login or signup form and never receive a password: they send the user to gatekeeper
  (see *Login flow*) and get tokens back.
- A new account has **no access to any app** until an admin grants it.
- The **user id** (a UUID) is what identifies a user in every app; it's the tokens' `sub`.
  Emails can change, so apps must never use the email as the user's key.
- **Forgotten passwords:** for now an admin sets a temporary password (see *Admin API —
  users and grants*) and gives it to the user. At the next login gatekeeper's **"change
  password" page** asks for it and for a new password before the user continues to the app.
  Apps do nothing for this: it happens inside the login flow.
- **Too many attempts:** login and signup attempts are limited per IP address (by the
  reverse proxy in front of gatekeeper); past the limit the page answers `429 Too Many
  Requests` for a while. There is no account lockout.
- The pages are English only and show no app branding.

## Registering an app

An admin registers each app through the admin API (see *Admin API — applications and
clients*), usually from Postman:

1. **Create the application** with a stable `code` (e.g. `mybudget`): it becomes the access
   token's `aud`, which your backend checks, and it can never change.
2. **Register one client per frontend** (e.g. `mybudget-web`), with its exact redirect URIs
   and post-logout redirect URIs: `https://...` (plain `http://` only on `localhost` /
   `127.0.0.1`, for development). Scopes: `openid` (required), `profile`, `email`. Clients
   are always public with PKCE.
3. **Ask for the web origins to be added** to `gatekeeper.cors.allowed-origins` (a deployment
   setting) so the browser can call the token endpoint.
4. **Grant users access** to the application with their roles (users admin API).

Registrations are **data, not configuration**: each environment (local, production) gets its
own, with its own URLs, done through the admin API.

**Example: mybudget, locally** (Vite dev server on `http://localhost:5173`; Postman requests in
the *Applications*, *Clients* and *Users* folders, as an admin):

1. `POST /api/v1/applications`
   `{ "code": "mybudget", "name": "My Budget" }`
2. `POST /api/v1/applications/mybudget/clients`
   ```json
   { "clientId": "mybudget-web", "name": "My Budget (web)",
     "redirectUris": ["http://localhost:5173/callback"],
     "postLogoutRedirectUris": ["http://localhost:5173/"],
     "scopes": ["openid", "profile", "email"] }
   ```
3. `http://localhost:5173` is already in the local `gatekeeper.cors.allowed-origins`.
4. For each user who signed up and waits for access (`GET /api/v1/users?hasAccess=false`):
   `POST /api/v1/users/{id}/access` `{ "applicationCode": "mybudget", "roles": ["USER"] }`.
   mybudget decides what its role names mean.

Closing an application (`active = false`) stops all its clients from getting or refreshing
tokens (`invalid_client`); grants are kept, so reopening it restores access.

## Login flow (web apps)

Standard **OAuth 2.1 authorization code + PKCE** with OpenID Connect. Use a certified
OIDC/OAuth library (`oidc-client-ts` for React, see *React setup* below) instead of writing
the flow by hand.

- **Discovery:** `{issuer}/.well-known/openid-configuration` lists every endpoint; libraries
  configure themselves from it. Locally the issuer is `http://localhost:8081`.
- **Client:** each app has a **public** client (no secret) registered in gatekeeper, with its
  exact redirect URIs and post-logout redirect URIs. PKCE (`S256`) is **required**. There is
  no consent screen (all apps are first-party). See *Registering an app*.
- **Access:** a user gets tokens for your app only while their account is active and an
  admin has granted them access to your application. A logged-in user without access sees
  gatekeeper's **"waiting for access" page** and is **not** sent back to your app (new users
  have no access until an admin grants it). If access is revoked between the login and the
  code exchange, the token request fails with `invalid_grant`: start the login again.
- **Temporary password:** a user whose password an admin has reset sees the "change
  password" page after logging in and only comes back to your app (with a code) once they've
  chosen a new password. Until then they get no tokens: a token request (or refresh) fails
  with `invalid_grant`, also for a session that was open before the reset.
- **Scopes:** `openid` always; add `profile` for `name` and `email` for `email` in the ID
  token and `userinfo`.
- **The flow:** the app sends the browser to `/oauth2/authorize`; gatekeeper shows its login
  page if there's no gatekeeper session yet (one session serves every app), then redirects
  back to the app's redirect URI with a `code` and the `state`. The app exchanges the code
  at `/oauth2/token` with its `code_verifier`. A code works **once** and for a few minutes;
  using it twice also **revokes the tokens issued from it**.
- **Access token lifetime:** 10 minutes. Refresh it before it expires (OIDC libraries do it
  for you, e.g. `automaticSilentRenew` with refresh tokens in `oidc-client-ts`).
- **Refresh tokens:** the code exchange also returns a `refresh_token` (web apps
  are public clients: no secret needed). To refresh:
  `POST /oauth2/token` with `grant_type=refresh_token`, `refresh_token` and `client_id`
  (form encoded, from the app's origin). The answer has a new access token, a new ID token
  (with `openid`) and a **new refresh token**: store it and drop the old one, which no
  longer works (`invalid_grant`). A refresh token lasts **30 days from its last use**, so an
  app used at least once a month keeps its login. Every refresh checks the user's access
  again: if they were deactivated, lost access, have a pending password reset or the
  refresh token expired, it fails with `invalid_grant` — start the login flow again. Keep
  the tokens out of reach of other code: in memory if you can, never in `localStorage`.
- **Logout:** first **revoke the refresh token** (`POST /oauth2/revoke` with `token`,
  `token_type_hint=refresh_token` and `client_id`; it also ends the access token), then send
  the browser to `end_session_endpoint` (`/connect/logout`) with `id_token_hint` (the ID
  token) and a registered `post_logout_redirect_uri`. That ends the gatekeeper session (the
  user must log in again in every app) and returns to the app. Ending the session alone does
  **not** invalidate refresh tokens: an app that skips the revocation stays logged in.
- **CORS:** the token exchange happens from the app's origin. gatekeeper only accepts origins
  in its `gatekeeper.cors.allowed-origins` setting (locally `http://localhost:5173`, mybudget's
  web app, and `http://localhost:5174`, gatekeeper's admin UI): ask for each app's origins to
  be added. The same origins may call gatekeeper's API (see *Calling gatekeeper's API*).
- Errors from these endpoints use the standard OAuth2 format (`{"error": "invalid_grant"}`),
  not the Problem Details of gatekeeper's API (see *OAuth2 errors in apps*).

### React setup

`oidc-client-ts` (directly, or through `react-oidc-context`, which wraps it) does the PKCE
code flow, the refresh and the logout. One `UserManager` for the whole app:

```ts
import { InMemoryWebStorage, UserManager, WebStorageStateStore } from 'oidc-client-ts';

export const userManager = new UserManager({
  authority: 'http://localhost:8081',               // gatekeeper's issuer, per environment
  client_id: 'mybudget-web',
  redirect_uri: 'http://localhost:5173/callback',   // exactly as registered
  post_logout_redirect_uri: 'http://localhost:5173/',
  response_type: 'code',                            // PKCE is added automatically
  scope: 'openid profile email',
  automaticSilentRenew: true,                       // refreshes with the refresh token before expiry
  revokeTokensOnSignout: true,                      // revokes the refresh token at logout
  userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
});
```

- **Log in:** `userManager.signinRedirect({ state: location.pathname })` sends the browser to
  gatekeeper.
- **Callback route** (`/callback`): `const user = await userManager.signinRedirectCallback()`,
  then navigate to `user.state` (where the user was). Show a spinner meanwhile.
- **Calling your API:** `Authorization: Bearer ${user.access_token}`. On a `401` from your
  backend, try `userManager.signinSilent()` once (a refresh), then `signinRedirect()`.
- **Renewal failed** (`userManager.events.addSilentRenewError`): the refresh token is no
  longer valid (expired, revoked, access lost): clear the user and show "Log in".
- **Tokens in memory** are lost on a page reload: call `signinRedirect()` again; gatekeeper's
  session (a cookie on gatekeeper's own domain) brings the user back at once, without the
  password. (`sessionStorage` would survive reloads but is readable by any script on the
  page; prefer memory.)
- **Waiting for access:** a user without a grant stays on gatekeeper's "waiting for access"
  page and never comes back to your callback. Your app just keeps showing "Log in"; once an
  admin grants access, logging in returns straight to the app.
- **Log out:** `userManager.signoutRedirect()`. With `revokeTokensOnSignout` it first revokes
  the tokens, then goes to gatekeeper's `end_session_endpoint` with the ID token and the
  `post_logout_redirect_uri`, and gatekeeper sends the browser back to your app.
- **User's name and email:** from `user.profile` (the ID token: `name`, `email`). For your
  backend, only the access token's `sub`.

## OAuth2 errors in apps

The token endpoint (`/oauth2/token`) answers errors as `{"error": "..."}` (maybe with an
`error_description`, never meant for users). What to do:

| `error` | Status | When | What the app does |
|---|---|---|---|
| `invalid_grant` | 400 | The code was already used, expired or doesn't match the PKCE verifier; the refresh token was already used, revoked or expired; the user was deactivated, lost access to your application or must change a temporary password | Clear the tokens and start the login again (`signinRedirect`) |
| `invalid_client` | 401 | Unknown `client_id`, or your application was closed by an admin | Configuration problem or app closed: show "not available", don't loop on login |
| `invalid_request` | 400 | A parameter is missing or repeated | A bug in the app |
| `invalid_scope` | 400 | A scope the client isn't registered for | A bug in the app's configuration |

On the **authorization endpoint** (`/oauth2/authorize`), an unknown `client_id` or a
`redirect_uri` that isn't registered exactly shows an error on gatekeeper's side (it never
redirects to an unknown address). Other errors come back to your redirect URI as
`?error=...&state=...` (e.g. `invalid_request` without PKCE); `signinRedirectCallback()`
throws them.

## Tokens and claims

All tokens are JWTs signed with RS256. The public keys are at `/oauth2/jwks`; each token's
header `kid` names the key that signed it.

**Access token** (send it to your API as `Authorization: Bearer <token>`):

| Claim | Value |
|---|---|
| `sub` | The **user id** (UUID). The only key to identify the user in your data. |
| `aud` | Your **application code**, e.g. `mybudget`. A single value can be a plain string or a one-item array (both are valid JWT); libraries accept both. |
| `roles` | The user's role names **in your application only**, e.g. `["USER"]`. A user without access gets no token at all. |
| `scope` | The granted scopes, e.g. `["openid","profile","email"]`. |
| `iss` | The issuer, e.g. `http://localhost:8081`. |
| `iat`, `nbf`, `exp`, `jti` | Standard. `exp` is 10 minutes after `iat`. |

No personal data in the access token. **ID token** (for the frontend only, never sent to APIs):
`sub`, `aud` = the client id, `email` (scope `email`), `name` (scope `profile`), `sid`,
`auth_time`. `userinfo` returns the same `sub`, `email` and `name`.

