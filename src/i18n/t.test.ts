import { describe, expect, it } from 'vitest'
import { t } from './t.ts'

describe('t', () => {
  it('returns the message for a key', () => {
    expect(t('auth.logout')).toBe('Log out')
  })

  it('fills the placeholders', () => {
    expect(t('auth.noAccess.text', { email: 'bob@example.com' })).toMatch(
      /^The account bob@example\.com does not/,
    )
  })

  it('leaves a placeholder without an argument as it is', () => {
    expect(t('auth.noAccess.text')).toMatch(/^The account \{email\} does not/)
  })
})
