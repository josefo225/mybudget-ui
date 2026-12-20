import { User } from 'oidc-client-ts'
import { describe, expect, it } from 'vitest'
import { fakeUser } from '../test/auth.ts'
import { hasUserRole } from './userManager.ts'

describe('hasUserRole', () => {
  it('is true when the access token roles include USER', () => {
    expect(hasUserRole(fakeUser({ roles: ['OWNER', 'USER'] }))).toBe(true)
  })

  it('is false without USER', () => {
    expect(hasUserRole(fakeUser({ roles: ['ADMIN'] }))).toBe(false)
    expect(hasUserRole(fakeUser({ roles: [] }))).toBe(false)
  })

  it('is false when the access token is not a JWT', () => {
    const user = new User({ access_token: 'opaque', token_type: 'Bearer', profile: fakeUser().profile })
    expect(hasUserRole(user)).toBe(false)
  })
})
