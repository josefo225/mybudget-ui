import type { LoaderFunctionArgs } from 'react-router'
import type { Account } from '../accounts/types.ts'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import type { CategoryNode } from '../categories/types.ts'
import type { Currency } from '../currencies/types.ts'
import { listQuery } from './transactionsLoader.ts'
import type { Transaction } from './types.ts'

/** Whether the account's initial balance is listed too: off unless the URL asks. */
export function includesInitial(params: URLSearchParams): boolean {
  return params.get('includeInitial') === 'true'
}

/**
 * The transactions of one account: the account (fixed by the address, never a filter), its
 * transactions with the URL's other filters (the initial balance only when asked), the
 * categories to filter by and the currencies (which symbols are ambiguous).
 */
export async function accountTransactionsLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const id = params.id ?? ''
  const search = new URL(request.url).searchParams
  const [account, transactions, categories, currencies] = await Promise.all([
    api.get<Account>(`/accounts/${encodeURIComponent(id)}`, { signal }),
    api.get<Page<Transaction>>('/transactions', {
      query: { accountId: id, ...listQuery(search), includeInitial: includesInitial(search) || null },
      signal,
    }),
    api.get<CategoryNode[]>('/categories', { signal }),
    api.get<Currency[]>('/currencies', { signal }),
  ])
  return { account, transactions, categories, currencies }
}
