import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { baseCurrencyCode } from '../configuration/requireBaseCurrency.ts'
import type { Setting } from '../configuration/types.ts'
import type { Currency } from '../currencies/types.ts'
import { includesPlanned } from './accountsLoader.ts'
import type { AccountGroup, GroupBy } from './types.ts'

/** How the URL's `by` groups the accounts: by bank unless it asks for currency. */
export function groupBy(params: URLSearchParams): GroupBy {
  return params.get('by') === 'CURRENCY' ? 'CURRENCY' : 'BANK'
}

/**
 * The home page: the open accounts in groups (by bank by default), with the totals the backend
 * calculates; balances without planned transactions unless the URL asks. The base currency
 * names the approximate totals; the currencies say which symbols are ambiguous.
 */
export async function homeLoader({ request }: LoaderFunctionArgs) {
  const search = new URL(request.url).searchParams
  const by = groupBy(search)
  const { signal } = request
  const [groups, settings, currencies] = await Promise.all([
    api.get<AccountGroup[]>('/accounts/groups', {
      query: { by, active: true, includeProjected: includesPlanned(search) },
      signal,
    }),
    api.get<Setting[]>('/configuration', { signal }),
    api.get<Currency[]>('/currencies', { signal }),
  ])
  return { groups, by, baseCurrency: baseCurrencyCode(settings), currencies }
}
