import { User } from 'oidc-client-ts'
import { userManager } from '../auth/userManager.ts'

type FakeUser = {
  roles?: string[]
  name?: string
  email?: string
  state?: unknown
}

/** A user as oidc-client-ts gives it after a login, with an unsigned fake access token. */
export function fakeUser({
  roles = ['USER'],
  name = 'Ana Budget',
  email = 'ana@example.com',
  state,
}: FakeUser = {}): User {
  const now = Math.floor(Date.now() / 1000)
  return new User({
    access_token: fakeJwt({ sub: 'user-1', aud: 'mybudget', roles, iat: now, exp: now + 600 }),
    token_type: 'Bearer',
    refresh_token: 'fake-refresh-token',
    scope: 'openid profile email',
    expires_at: now + 600,
    profile: {
      sub: 'user-1',
      iss: 'http://gatekeeper.test',
      aud: 'mybudget-web-test',
      exp: now + 600,
      iat: now,
      name,
      email,
    },
    userState: state,
  })
}

/** Stores the user and tells the app, as a completed login does. */
export async function logInAs(user: User = fakeUser()): Promise<void> {
  await userManager.storeUser(user)
  await userManager.events.load(user)
}

function fakeJwt(payload: object): string {
  return `${base64Url({ alg: 'none' })}.${base64Url(payload)}.signature`
}

function base64Url(part: object): string {
  return btoa(JSON.stringify(part)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
}
