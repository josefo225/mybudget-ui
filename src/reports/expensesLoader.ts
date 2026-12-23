import type { LoaderFunctionArgs } from 'react-router'
import { includesPlanned } from '../accounts/accountsLoader.ts'
import type { Account } from '../accounts/types.ts'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { todayIso } from '../money/format.ts'
import type { ExpensesReport } from './types.ts'

/**
 * The report's dates from the URL; by default this month so far (the 1st to today). Call it
 * outside rendering: today changes.
 */
export function reportDates(params: URLSearchParams): { dateFrom: string; dateTo: string } {
  const today = todayIso()
  return {
    dateFrom: params.get('dateFrom') || `${today.slice(0, 8)}01`,
    dateTo: params.get('dateTo') || today,
  }
}

/** Whether the report counts closed accounts too: off unless the URL asks (the backend's default). */
export function includesClosed(params: URLSearchParams): boolean {
  return params.get('includeInactive') === 'true'
}

/**
 * The expenses report for the URL's dates and account (all open accounts, in the base currency,
 * by default), without planned transactions or closed accounts unless asked; and every account,
 * to filter by one.
 */
export async function expensesLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const search = new URL(request.url).searchParams
  const dates = reportDates(search)
  const accountId = search.get('accountId')
  const [report, accounts] = await Promise.all([
    api.get<ExpensesReport>('/reports/expenses-by-category', {
      query: {
        ...dates,
        accountId,
        includeProjected: includesPlanned(search),
        includeInactive: includesClosed(search),
      },
      signal,
    }),
    api.get<Page<Account>>('/accounts', { query: { size: 100 }, signal }),
  ])
  const account = accounts.content.find(({ id }) => String(id) === accountId) ?? null
  return { report, accounts: accounts.content, account }
}
