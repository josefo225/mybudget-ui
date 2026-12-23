import { describe, expect, it } from 'vitest'
import { suggestedStart } from './period.ts'

describe('suggested start date', () => {
  it('starts a monthly budget on the 1st of this month', () => {
    expect(suggestedStart('MONTHLY', '2026-12-23')).toBe('2026-12-01')
  })

  it('starts a yearly budget on January 1st', () => {
    expect(suggestedStart('YEARLY', '2026-12-23')).toBe('2026-01-01')
  })

  it('starts a weekly budget today', () => {
    expect(suggestedStart('WEEKLY', '2026-12-23')).toBe('2026-12-23')
  })
})
