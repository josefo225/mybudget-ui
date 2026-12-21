import { describe, expect, it } from 'vitest'
import { amountDecimals } from './settings.ts'
import type { Setting } from './types.ts'

const setting = (value: string): Setting => ({ name: 'amountDecimals', value, description: null, version: 0 })

describe('amountDecimals', () => {
  it("reads the user's setting, or the backend's default of 4", () => {
    expect(amountDecimals([setting('2')])).toBe(2)
    expect(amountDecimals([setting('0')])).toBe(0)
    expect(amountDecimals([])).toBe(4)
    expect(amountDecimals([setting('9')])).toBe(4)
  })
})
