import type { Currency } from './types.ts'

// The browser's language: currency names are display, not user data.
const names = new Intl.DisplayNames(undefined, { type: 'currency', fallback: 'none' })

/** The currency's name in the user's language, or the API's English name when the browser has none. */
export function currencyName(currency: Currency): string {
  return names.of(currency.code) ?? currency.name
}
