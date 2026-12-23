import type { LoaderFunctionArgs } from 'react-router'
import { includesPlanned } from '../accounts/accountsLoader.ts'
import { api } from '../api/api.ts'
import { todayIso } from '../money/format.ts'
import { loadBaseCurrency } from './baseCurrency.ts'
import { suggestedStart } from './period.ts'
import type { Budget, BudgetProgress } from './types.ts'

/**
 * The budget page: the budget and its progress for the URL's start date (suggested from the
 * period without one), without planned transactions unless the URL asks.
 */
export async function budgetLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const path = `/budgets/${encodeURIComponent(params.id ?? '')}`
  const search = new URL(request.url).searchParams
  const [budget, base] = await Promise.all([api.get<Budget>(path, { signal }), loadBaseCurrency(signal)])
  const progress = await api.get<BudgetProgress>(`${path}/progress`, {
    query: {
      startDate: search.get('startDate') || suggestedStart(budget.period, todayIso()),
      includeProjected: includesPlanned(search),
    },
    signal,
  })
  return { budget, progress, base }
}
