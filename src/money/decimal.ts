/*
 * Exact arithmetic on plain decimal strings ("2500.50"), for the calculations the owner approved
 * in the frontend: the exchange rate ↔ base amount help, and a transfer's rate between its two
 * amounts, both shown while typing (CLAUDE.md, Main principles). The values are scaled integers in BigInt, never JS numbers, so no digit is lost.
 * Results are rounded half-up to the decimals asked for.
 */

/** A plain decimal with a point, as the API writes amounts and rates. */
const DECIMAL = /^(\d+)(?:\.(\d+))?$/

type Scaled = { digits: bigint; scale: number }

/** "12.50" → 1250 with scale 2; null when it isn't a plain decimal. */
function parse(value: string): Scaled | null {
  const match = DECIMAL.exec(value.trim())
  if (!match) {
    return null
  }
  const [, whole, fraction = ''] = match
  return { digits: BigInt(whole + fraction), scale: fraction.length }
}

function tenTo(power: number): bigint {
  return 10n ** BigInt(power)
}

/** `numerator / denominator` rounded half-up to a whole number (both positive). */
function roundedDivision(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator
  return (numerator % denominator) * 2n >= denominator ? quotient + 1n : quotient
}

/** A scaled whole number as text with `decimals` decimals: 1250, 2 → "12.50". */
function format(digits: bigint, decimals: number): string {
  if (decimals === 0) {
    return digits.toString()
  }
  const text = digits.toString().padStart(decimals + 1, '0')
  return `${text.slice(0, -decimals)}.${text.slice(-decimals)}`
}

/** `a × b` with `decimals` decimals (half-up), or null when either isn't a plain decimal. */
export function multiply(a: string, b: string, decimals: number): string | null {
  const x = parse(a)
  const y = parse(b)
  if (!x || !y) {
    return null
  }
  // The product has the scale of both; bring it to the decimals asked for.
  const scale = x.scale + y.scale
  const product = x.digits * y.digits
  const digits =
    decimals >= scale ? product * tenTo(decimals - scale) : roundedDivision(product, tenTo(scale - decimals))
  return format(digits, decimals)
}

/** `a ÷ b` with `decimals` decimals (half-up), or null when either isn't a plain decimal or b is zero. */
export function divide(a: string, b: string, decimals: number): string | null {
  const x = parse(a)
  const y = parse(b)
  if (!x || !y || y.digits === 0n) {
    return null
  }
  // (x.digits / 10^x.scale) / (y.digits / 10^y.scale), scaled by 10^decimals.
  const numerator = x.digits * tenTo(y.scale + decimals)
  const denominator = y.digits * tenTo(x.scale)
  return format(roundedDivision(numerator, denominator), decimals)
}
