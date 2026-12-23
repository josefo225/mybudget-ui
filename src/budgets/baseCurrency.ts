import { api } from '../api/api.ts'
import { baseCurrencyCode } from '../configuration/requireBaseCurrency.ts'
import { amountDecimals } from '../configuration/settings.ts'
import type { Setting } from '../configuration/types.ts'
import type { Currency } from '../currencies/types.ts'

/**
 * What the budget forms need about money: the user's base currency (every total is in it), every
 * currency a category can be planned in, and the decimals of the "amount in the base currency" help.
 */
export async function loadBudgetCurrencies(signal: AbortSignal) {
  const [settings, currencies] = await Promise.all([
    api.get<Setting[]>('/configuration', { signal }),
    api.get<Currency[]>('/currencies', { signal }),
  ])
  const code = baseCurrencyCode(settings)
  const base = currencies.find((currency) => currency.code === code)
  if (!base) {
    // requireBaseCurrency runs before every budget page: it is always set here.
    throw new Error(`The base currency ${code ?? '(none)'} is not a known currency`)
  }
  return { base, currencies, amountDecimals: amountDecimals(settings) }
}

/** The user's base currency, which every budget total is in. */
export async function loadBaseCurrency(signal: AbortSignal): Promise<Currency> {
  return (await loadBudgetCurrencies(signal)).base
}
