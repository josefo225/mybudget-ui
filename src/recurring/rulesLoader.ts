import type { LoaderFunctionArgs } from 'react-router'
import type { Account } from '../accounts/types.ts'
import { api, type Query } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { activeFilter } from '../components/listParams.ts'
import type { RecurringTransaction } from './types.ts'

/** The query parameters GET /recurring-transactions knows that the page's URL passes on as they are. */
const PASSED_ON = ['accountId', 'description', 'page', 'size']

/**
 * The rules page: the URL's filters and paging (soonest next date first), open rules by default;
 * and every account, to filter by one.
 */
export async function rulesLoader({ request }: LoaderFunctionArgs) {
  const search = new URL(request.url).searchParams
  const active = activeFilter(search)
  const query: Query = { active: active === 'any' ? null : active }
  for (const name of PASSED_ON) {
    query[name] = search.get(name)
  }
  const [rules, accounts] = await Promise.all([
    api.get<Page<RecurringTransaction>>('/recurring-transactions', { query, signal: request.signal }),
    api.get<Page<Account>>('/accounts', { query: { size: 100 }, signal: request.signal }),
  ])
  return { rules, accounts: accounts.content }
}
