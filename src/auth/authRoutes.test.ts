import { describe, expect, it } from 'vitest'
import { safeReturnPath } from './authRoutes.ts'

describe('safeReturnPath', () => {
  it('keeps a path of this app, with its query', () => {
    expect(safeReturnPath('/accounts?active=true')).toBe('/accounts?active=true')
  })

  it.each([
    ['another site', 'https://evil.example.com/'],
    ['a protocol-relative URL', '//evil.example.com/'],
    ['a backslash trick', '/\\evil.example.com/'],
    ['the callback itself', '/callback?code=abc'],
    ['a relative path', 'accounts'],
    ['no state', undefined],
    ['a non-string state', { path: '/' }],
  ])('goes home instead of %s', (_, state) => {
    expect(safeReturnPath(state)).toBe('/')
  })
})
