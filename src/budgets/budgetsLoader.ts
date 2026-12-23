import type { LoaderFunctionArgs } from 'react-router'
import { api, type Query } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { activeFilter } from '../components/listParams.ts'
import { loadBaseCurrency } from './baseCurrency.ts'
import type { Budget } from './types.ts'

/** The query parameters GET /budgets knows that the page's URL passes on as they are. */
const PASSED_ON = ['name', 'page', 'size', 'sort']

/**
 * The budgets page: the URL's filters, sorting and paging (the API checks them), open budgets
 * by default. The totals are in the base currency.
 */
export async function budgetsLoader({ request }: LoaderFunctionArgs) {
  const search = new URL(request.url).searchParams
  const active = activeFilter(search)
  const query: Query = { active: active === 'any' ? null : active }
  for (const name of PASSED_ON) {
    query[name] = search.get(name)
  }
  const [budgets, base] = await Promise.all([
    api.get<Page<Budget>>('/budgets', { query, signal: request.signal }),
    loadBaseCurrency(request.signal),
  ])
  return { budgets, base }
}
