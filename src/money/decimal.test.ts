import { describe, expect, it } from 'vitest'
import { divide, multiply } from './decimal.ts'

describe('multiply', () => {
  it('multiplies exactly, padding or rounding half-up to the decimals asked', () => {
    expect(multiply('120', '510.25', 4)).toBe('61230.0000')
    expect(multiply('2.5', '0.001950', 2)).toBe('0.00')
    expect(multiply('3', '3.333333', 2)).toBe('10.00')
    expect(multiply('1.005', '1', 2)).toBe('1.01')
    expect(multiply('1.004', '1', 2)).toBe('1.00')
    expect(multiply('7', '3', 0)).toBe('21')
  })

  it('keeps every digit of big amounts (no floating point)', () => {
    expect(multiply('999999999999999.9999', '1.000001', 4)).toBe('1000000999999999.9999')
  })

  it('gives null for anything but a plain decimal', () => {
    expect(multiply('', '1', 2)).toBeNull()
    expect(multiply('1,5', '1', 2)).toBeNull()
    expect(multiply('1.', '1', 2)).toBeNull()
    expect(multiply('-1', '1', 2)).toBeNull()
    expect(multiply('abc', '1', 2)).toBeNull()
  })
})

describe('divide', () => {
  it('divides exactly, rounding half-up to the decimals asked', () => {
    expect(divide('61230.00', '120', 6)).toBe('510.250000')
    expect(divide('10', '3', 6)).toBe('3.333333')
    expect(divide('20', '3', 6)).toBe('6.666667')
    expect(divide('4.88', '2500.50', 6)).toBe('0.001952')
    expect(divide('1', '8', 2)).toBe('0.13')
  })

  it('keeps every digit of big amounts', () => {
    expect(divide('1000000000000000000', '0.000001', 0)).toBe('1000000000000000000000000')
  })

  it('gives null when the divisor is zero or a value is not a plain decimal', () => {
    expect(divide('10', '0', 6)).toBeNull()
    expect(divide('10', '0.00', 6)).toBeNull()
    expect(divide('', '3', 6)).toBeNull()
    expect(divide('10', 'x', 6)).toBeNull()
  })
})
