import { describe, expect, it } from 'vitest'
import { formatAmount, formatDate, formatFlowAmount, formatRate, sharesSymbol, todayIso } from './format.ts'

const CRC = { code: 'CRC', name: 'Costa Rican colón', symbol: '₡' }
const MXN = { code: 'MXN', name: 'Mexican peso', symbol: '$' }
const USD = { code: 'USD', name: 'US dollar', symbol: '$' }
const en = { locale: 'en-US' }

describe('formatAmount', () => {
  it("keeps the string's decimals: the backend already rounded them", () => {
    expect(formatAmount('1000.5000', CRC, en)).toBe('₡1,000.5000')
    expect(formatAmount('1000.50', CRC, en)).toBe('₡1,000.50')
    expect(formatAmount('1000', CRC, en)).toBe('₡1,000')
  })

  it('keeps every digit of a big amount (never a floating-point number)', () => {
    expect(formatAmount('123456789012345.1234', CRC, en)).toBe('₡123,456,789,012,345.1234')
    expect(formatAmount('9007199254740993.01', USD, en)).toBe('$9,007,199,254,740,993.01')
  })

  it('marks a negative amount with a real minus sign', () => {
    expect(formatAmount('-320.50', USD, en)).toBe('\u2212$320.50')
  })

  it('shows zero', () => {
    expect(formatAmount('0.0000', MXN, en)).toBe('$0.0000')
  })

  it("uses each currency's own symbol", () => {
    expect(formatAmount('1.00', CRC, en)).toBe('₡1.00')
    expect(formatAmount('1.00', MXN, en)).toBe('$1.00')
    expect(formatAmount('1.00', USD, en)).toBe('$1.00')
  })

  it('adds the code when asked (an ambiguous symbol)', () => {
    expect(formatAmount('320.50', USD, { ...en, withCode: true })).toBe('$320.50 USD')
    expect(formatAmount('320.50', MXN, { ...en, withCode: true })).toBe('$320.50 MXN')
  })

  it("groups and separates as the user's language does", () => {
    expect(formatAmount('1000.5000', CRC, { locale: 'es-CR' })).toBe('₡1\u00a0000,5000')
  })
})

describe('formatFlowAmount', () => {
  it('signs an inflow with + and an outflow with −', () => {
    expect(formatFlowAmount('850000.00', 'INFLOW', CRC, en)).toBe('+₡850,000.00')
    expect(formatFlowAmount('2500.50', 'OUTFLOW', CRC, en)).toBe('\u2212₡2,500.50')
  })
})

describe('formatRate', () => {
  it('keeps the decimals of a small rate, without a symbol', () => {
    expect(formatRate('0.001950', 'en-US')).toBe('0.001950')
    expect(formatRate('512.500000', 'en-US')).toBe('512.500000')
  })
})

describe('sharesSymbol', () => {
  it('is true when another currency shows the same symbol', () => {
    expect(sharesSymbol(USD, [CRC, MXN, USD])).toBe(true)
    expect(sharesSymbol(CRC, [CRC, MXN, USD])).toBe(false)
    expect(sharesSymbol(USD, [CRC, USD])).toBe(false)
  })
})

describe('formatDate', () => {
  it('shows the same day, whatever the time zone', () => {
    expect(formatDate('2026-12-20', 'en-US')).toBe('Dec 20, 2026')
    expect(formatDate('2026-01-01', 'en-US')).toBe('Jan 1, 2026')
    expect(formatDate('2026-12-31', 'en-US')).toBe('Dec 31, 2026')
  })

  it("follows the user's language", () => {
    expect(formatDate('2026-12-20', 'es-CR')).toMatch(/^20 dic 2026$|^20 dic\. 2026$/)
  })

  it('shows anything that is not a date as it came', () => {
    expect(formatDate('20/12/2026', 'en-US')).toBe('20/12/2026')
  })
})

describe('todayIso', () => {
  it('writes the local date as the API does, with two-digit month and day', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(todayIso(new Date(2026, 11, 20, 0, 1))).toBe('2026-12-20')
  })
})
