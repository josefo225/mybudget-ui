import type { Currency } from '../currencies/types.ts'
import type { Flow } from './types.ts'

/*
 * How money, rates and dates are shown. Display only, never calculation (CLAUDE.md, Money and
 * dates): amounts stay strings from the API to Intl.NumberFormat, which formats a decimal
 * string exactly; they are never turned into a JS number. `locale` is for tests: the app uses
 * the browser's language.
 */

/** A real minus sign (U+2212): the hyphen of the API's strings reads as a dash. */
const MINUS = '\u2212'

type AmountOptions = {
  /** Adds the currency code after the amount, where the symbol is ambiguous ("$320.50 USD"). */
  withCode?: boolean
  locale?: string
}

/**
 * An amount from the API ("-1000.5000") with its currency's symbol: "−₡1,000.5000". As many
 * decimals as the string has: the backend already rounded them to the user's settings.
 */
export function formatAmount(
  amount: string,
  currency: Currency,
  { withCode, locale }: AmountOptions = {},
): string {
  const negative = amount.startsWith('-')
  const number = formatDecimal(negative ? amount.slice(1) : amount, locale)
  return `${negative ? MINUS : ''}${currency.symbol}${number}${withCode ? ` ${currency.code}` : ''}`
}

/** A transaction's amount (always positive) with the sign of its flow: "+₡850,000.00", "−₡2,500.50". */
export function formatFlowAmount(
  amount: string,
  flow: Flow,
  currency: Currency,
  options?: AmountOptions,
): string {
  return `${flow === 'INFLOW' ? '+' : MINUS}${formatAmount(amount, currency, options)}`
}

/** An exchange rate ("0.001950"), with its own decimals and no symbol. */
export function formatRate(rate: string, locale?: string): string {
  return formatDecimal(rate, locale)
}

/** Whether another of the currencies shows the same symbol (USD and MXN are both "$"): then show the code too. */
export function sharesSymbol(currency: Currency, currencies: Currency[]): boolean {
  return currencies.some((other) => other.code !== currency.code && other.symbol === currency.symbol)
}

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * A date-only value from the API ("2026-12-20") as the user reads it ("Dec 20, 2026"). It has no
 * time zone: it is placed at midnight UTC and formatted in UTC, so the day never shifts with the
 * browser's time zone (as `new Date("2026-12-20")` read in local time would). Anything else is
 * shown as it came.
 */
export function formatDate(date: string, locale?: string): string {
  const match = DATE.exec(date)
  if (!match) {
    return date
  }
  const [, year, month, day] = match
  const utcMidnight = Date.UTC(Number(year), Number(month) - 1, Number(day))
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(utcMidnight)
}

/** A plain decimal string ("1000.5000"), grouped for the locale, keeping all its decimals. */
function formatDecimal(value: string, locale?: string): string {
  const decimals = value.split('.')[1]?.length ?? 0
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value as Intl.StringNumericLiteral)
}

/**
 * Today's date in the browser's time zone as the API writes dates ("2026-12-20"): the default of
 * a date field. Call it outside rendering (in a loader): it changes with time.
 */
export function todayIso(now = new Date()): string {
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0')
}
