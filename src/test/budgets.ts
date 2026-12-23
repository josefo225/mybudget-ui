import { baseCurrencySetting, currencies, jsonResponse, mockApiRequests, type ApiRequest } from './api.ts'
import { testTree } from './categories.ts'
import type { Budget, BudgetProgress } from '../budgets/types.ts'

/** The test budget: monthly, open, Food (500) and Furniture (150) of the test category tree. */
export function testBudget(fields: Partial<Budget> = {}): Budget {
  return {
    id: 1,
    name: 'Home',
    period: 'MONTHLY',
    active: true,
    version: 0,
    total: '650.0000',
    categories: [
      { category: { id: 1, name: 'Food' }, amount: '500.0000' },
      { category: { id: 4, name: 'Furniture' }, amount: '150.0000' },
    ],
    ...fields,
  }
}

/** The test budget's progress from `startDate`: Food over budget, Furniture under. */
export function testProgress(startDate: string, fields: Partial<BudgetProgress> = {}): BudgetProgress {
  return {
    id: 1,
    name: 'Home',
    period: 'MONTHLY',
    startDate,
    endDate: '2027-01-14',
    planned: '650.0000',
    spent: '560.0000',
    remaining: '90.0000',
    status: 'UNDER',
    categories: [
      {
        category: { id: 1, name: 'Food' },
        planned: '500.0000',
        spent: '520.0000',
        remaining: '-20.0000',
        status: 'OVER',
      },
      {
        category: { id: 4, name: 'Furniture' },
        planned: '150.0000',
        spent: '40.0000',
        remaining: '110.0000',
        status: 'UNDER',
      },
    ],
    ...fields,
  }
}

/** The suggestions of a category field (its datalist), as the user can pick them. */
export function suggestions(input: HTMLElement): string[] {
  return input instanceof HTMLInputElement
    ? Array.from(input.list?.options ?? [], (option) => option.value)
    : []
}

/**
 * A fake backend with the test budget (id 1) over the test category tree: `PUT` and
 * `PATCH /active` change it (version + 1) unless `change` answers something else (a Response).
 */
export function mockBudgetBackend({
  budget = testBudget(),
  change,
}: { budget?: Budget; change?: (request: ApiRequest) => Response | undefined } = {}) {
  let current = budget
  return mockApiRequests((request) => {
    const { pathname, searchParams } = request.url
    const answer = request.method === 'GET' ? undefined : change?.(request)
    if (answer) return answer
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/categories')) return testTree()
    if (pathname.endsWith('/budgets/1/progress')) return testProgress(searchParams.get('startDate') ?? '')
    if (pathname.endsWith('/budgets/1/active') && request.method === 'PATCH') {
      current = { ...current, active: false, version: current.version + 1 }
      return current
    }
    if (pathname.endsWith('/budgets/1') && request.method === 'PUT') {
      current = { ...current, version: current.version + 1 }
      return current
    }
    if (pathname.endsWith('/budgets/1')) return current
    return jsonResponse(404, { status: 404, code: 'budget.notFound', args: { id: 99 }, requestId: 'req-404' })
  })
}
