import { describe, expect, it } from 'vitest'
import { returnWith } from './backTo.ts'

describe('returnWith', () => {
  it('adds the message to the list address, keeping its filters', () => {
    expect(returnWith('/transactions', 'created', '/x')).toBe('/transactions?created')
    expect(returnWith('/transactions?status=PENDING', 'created', '/x')).toBe(
      '/transactions?status=PENDING&created',
    )
    expect(returnWith('/transactions?created', 'created', '/x')).toBe('/transactions?created')
  })

  it('never returns outside the app', () => {
    expect(returnWith('https://evil.example/', 'created', '/transactions')).toBe('/transactions?created')
    expect(returnWith('//evil.example/', 'created', '/transactions')).toBe('/transactions?created')
    expect(returnWith('', 'created', '/transactions')).toBe('/transactions?created')
  })
})
