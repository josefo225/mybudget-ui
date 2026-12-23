import { api } from '../api/api.ts'
import { baseCurrencyCode } from '../configuration/requireBaseCurrency.ts'
import type { Setting } from '../configuration/types.ts'
import type { Currency } from '../currencies/types.ts'

/** The user's base currency, which every budget amount is in. */
export async function loadBaseCurrency(signal: AbortSignal): Promise<Currency> {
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
  return base
}
