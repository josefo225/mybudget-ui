import type { LoaderFunctionArgs } from 'react-router'
import type { Account } from '../accounts/types.ts'
import { api, type Query } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import type { CategoryNode } from '../categories/types.ts'
import type { Currency } from '../currencies/types.ts'
import type { Transaction } from './types.ts'

/** The query parameters GET /transactions knows that a list's URL passes on as they are. */
const PASSED_ON = [
  'categoryId',
  'uncategorized',
  'type',
  'status',
  'dateFrom',
  'dateTo',
  'description',
  'page',
  'size',
]

/** The list's filters and page from its URL, as GET /transactions reads them (the API checks them). */
export function listQuery(search: URLSearchParams): Query {
  const query: Query = {}
  for (const name of PASSED_ON) {
    query[name] = search.get(name)
  }
  return query
}

/** The most accounts one request returns (the API's page limit): the account filter's choices. */
const ACCOUNTS_PAGE = 100

/**
 * The transactions page: the URL's filters and page (the API checks them), newest first. Also
 * the filters' choices (every account and category, open or closed) and the currencies (which
 * symbols are ambiguous).
 */
export async function transactionsLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const search = new URL(request.url).searchParams
  const query: Query = { accountId: search.get('accountId'), ...listQuery(search) }
  const [transactions, accounts, categories, currencies] = await Promise.all([
    api.get<Page<Transaction>>('/transactions', { query, signal }),
    api.get<Page<Account>>('/accounts', { query: { size: ACCOUNTS_PAGE }, signal }),
    api.get<CategoryNode[]>('/categories', { signal }),
    api.get<Currency[]>('/currencies', { signal }),
  ])
  return { transactions, accounts: accounts.content, categories, currencies }
}
