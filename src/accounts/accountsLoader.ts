import type { LoaderFunctionArgs } from 'react-router'
import { api, type Query } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { activeFilter } from '../components/listParams.ts'
import type { Currency } from '../currencies/types.ts'
import type { Account } from './types.ts'

/** The query parameters GET /accounts knows that the page's URL passes on as they are. */
const PASSED_ON = ['name', 'page', 'size', 'sort']

/** Whether the list's balances include planned (PROJECTED) transactions: off unless the URL asks. */
export function includesPlanned(params: URLSearchParams): boolean {
  return params.get('includeProjected') === 'true'
}

/**
 * The accounts page: the URL's filters, sorting and paging (the API checks them). By default
 * open accounts only, and balances without planned transactions (the money there is now). The
 * currencies say which symbols are ambiguous (USD and MXN are both "$").
 */
export async function accountsLoader({ request }: LoaderFunctionArgs) {
  const search = new URL(request.url).searchParams
  const active = activeFilter(search)
  const query: Query = {
    active: active === 'any' ? null : active,
    includeProjected: includesPlanned(search),
  }
  for (const name of PASSED_ON) {
    query[name] = search.get(name)
  }
  const [accounts, currencies] = await Promise.all([
    api.get<Page<Account>>('/accounts', { query, signal: request.signal }),
    api.get<Currency[]>('/currencies', { signal: request.signal }),
  ])
  return { accounts, currencies }
}
