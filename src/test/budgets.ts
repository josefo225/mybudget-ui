import { screen, within } from '@testing-library/react'
import { baseCurrencySetting, currencies, jsonResponse, mockApiRequests, type ApiRequest } from './api.ts'

const crc = currencies[0]
import { testTree } from './categories.ts'
import type { Budget, BudgetProgress } from '../budgets/types.ts'

/** A money out line of the test budget, in the base currency (CRC). */
function budgetLine(
  id: number,
  name: string,
  fullName: string,
  amount: string,
): Budget['categories'][number] {
  return {
    category: { id, name },
    fullName,
    type: 'OUTFLOW',
    currency: crc,
    amount,
    exchangeRate: '1.000000',
    baseAmount: amount,
  }
}

/** The test budget: monthly, open, money out for Food (500) and Furniture (150) of the test category tree. */
export function testBudget(fields: Partial<Budget> = {}): Budget {
  return {
    id: 1,
    name: 'Home',
    period: 'MONTHLY',
    active: true,
    version: 0,
    totalInflow: '0.0000',
    totalOutflow: '650.0000',
    balance: '-650.0000',
    categories: [
      budgetLine(1, 'Food', 'Food', '500.0000'),
      budgetLine(4, 'Furniture', 'Home > Furniture', '150.0000'),
    ],
    ...fields,
  }
}

/** The test budget's progress from `startDate`: money out only, Food over budget, Furniture under. */
export function testProgress(startDate: string, fields: Partial<BudgetProgress> = {}): BudgetProgress {
  return {
    id: 1,
    name: 'Home',
    period: 'MONTHLY',
    startDate,
    endDate: '2027-01-14',
    inflow: null,
    outflow: { planned: '650.0000', actual: '560.0000', remaining: '90.0000', status: 'UNDER' },
    balance: { planned: '-650.0000', actual: '-560.0000' },
    categories: [
      {
        category: { id: 1, name: 'Food' },
        fullName: 'Food',
        type: 'OUTFLOW',
        currency: crc,
        amount: '500.0000',
        planned: '500.0000',
        actual: '520.0000',
        remaining: '-20.0000',
        status: 'OVER',
      },
      {
        category: { id: 4, name: 'Furniture' },
        fullName: 'Home > Furniture',
        type: 'OUTFLOW',
        currency: crc,
        amount: '150.0000',
        planned: '150.0000',
        actual: '40.0000',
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
 * Its progress is `testProgress` unless `progress` gives another one.
 */
export function mockBudgetBackend({
  budget = testBudget(),
  progress = testProgress,
  change,
}: {
  budget?: Budget
  progress?: (startDate: string) => BudgetProgress
  change?: (request: ApiRequest) => Response | undefined
} = {}) {
  let current = budget
  return mockApiRequests((request) => {
    const { pathname, searchParams } = request.url
    const answer = request.method === 'GET' ? undefined : change?.(request)
    if (answer) return answer
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/categories')) return testTree()
    if (pathname.endsWith('/budgets/1/progress')) return progress(searchParams.get('startDate') ?? '')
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

/** The fields of a budget form's category line `n` (from 1), found by its name. */
export function line(n: number) {
  return within(screen.getByRole('group', { name: `Category line ${n}` }))
}

/** Like `line`, waiting for the form to show. */
export async function findLine(n: number) {
  return within(await screen.findByRole('group', { name: `Category line ${n}` }))
}
