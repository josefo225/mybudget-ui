import type { Account } from '../accounts/types.ts'
import type { RecurringTransaction } from '../recurring/types.ts'
import type { Transaction } from '../transactions/types.ts'
import { baseCurrencySetting, currencies, jsonResponse, mockApiRequests, type ApiRequest } from './api.ts'
import { testTree } from './categories.ts'

const [crc, , usd] = currencies

/** The test accounts: Bank in the base currency (CRC), Wallet in USD. */
export const testAccounts: Account[] = [
  {
    id: 1,
    name: 'Bank',
    currency: crc,
    accountType: 'BANK',
    bank: 'BAC',
    active: true,
    version: 0,
    balance: '0.0000',
  },
  {
    id: 2,
    name: 'Wallet',
    currency: usd,
    accountType: 'CASH',
    bank: null,
    active: true,
    version: 0,
    balance: '0.0000',
  },
]

/** The rent: monthly from Bank (CRC), due on 2026-12-01. */
export function rent(fields: Partial<RecurringTransaction> = {}): RecurringTransaction {
  return {
    id: 3,
    account: { id: 1, name: 'Bank', currency: crc },
    description: 'Rent',
    type: 'OUTFLOW',
    amount: '250000.0000',
    category: { id: 3, name: 'Home' },
    frequency: 'MONTHLY',
    startDate: '2026-01-01',
    endDate: null,
    nextDate: '2026-12-01',
    active: true,
    version: 1,
    ...fields,
  }
}

/** A subscription: monthly from Wallet (USD, so saving asks for the rate), due on 2026-12-10. */
export function subscription(fields: Partial<RecurringTransaction> = {}): RecurringTransaction {
  return rent({
    id: 4,
    account: { id: 2, name: 'Wallet', currency: usd },
    description: 'Streaming',
    amount: '15.9900',
    category: null,
    startDate: '2026-06-10',
    nextDate: '2026-12-10',
    ...fields,
  })
}

/** The transaction a save creates from a rule's next date. */
function savedFrom(rule: RecurringTransaction, body: { amount?: string }): Transaction {
  return {
    id: 50,
    date: rule.nextDate ?? '',
    account: rule.account,
    description: rule.description,
    type: rule.type,
    amount: body.amount ?? rule.amount,
    exchangeRate: '1',
    baseAmount: body.amount ?? rule.amount,
    category: rule.category,
    status: 'PROJECTED',
    bankDate: null,
    bankReference: null,
    bankDescription: null,
    transferTransactionId: null,
    version: 0,
  }
}

const page = <T>(content: T[]) => ({
  content,
  page: { size: 20, number: 0, totalElements: content.length, totalPages: content.length > 0 ? 1 : 0 },
})

/**
 * A fake backend for the recurring transaction pages. Saving or skipping a date moves the rule
 * far ahead (no longer due) with a new version; `PUT` and `PATCH /active` change it too.
 * `change` can answer a non-GET request with something else (a Response).
 */
export function mockRecurringBackend({
  rules = [rent(), subscription()],
  change,
}: { rules?: RecurringTransaction[]; change?: (request: ApiRequest) => Response | undefined } = {}) {
  let current = rules
  const update = (id: number, fields: Partial<RecurringTransaction>) => {
    current = current.map((rule) =>
      rule.id === id ? { ...rule, ...fields, version: rule.version + 1 } : rule,
    )
    return current.find((rule) => rule.id === id)
  }
  return mockApiRequests((request) => {
    const { pathname, searchParams } = request.url
    const answer = request.method === 'GET' ? undefined : change?.(request)
    if (answer) return answer
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/categories')) return testTree()
    if (pathname.endsWith('/accounts')) return page(testAccounts)
    if (pathname.endsWith('/recurring-transactions') && request.method === 'POST') {
      return jsonResponse(201, rent({ id: 9 }))
    }
    if (pathname.endsWith('/recurring-transactions')) {
      const until = searchParams.get('dueUntil')
      return page(current.filter((rule) => !until || (rule.nextDate !== null && rule.nextDate <= until)))
    }
    const id = Number(/\/recurring-transactions\/(\d+)/.exec(pathname)?.[1])
    const rule = current.find((item) => item.id === id)
    if (!rule) {
      return jsonResponse(404, {
        status: 404,
        code: 'recurringTransaction.notFound',
        args: { id },
        requestId: 'req-404',
      })
    }
    if (pathname.endsWith('/transactions')) {
      const transaction = savedFrom(rule, request.body as { amount?: string })
      update(id, { nextDate: '2099-01-01' })
      return jsonResponse(201, transaction)
    }
    if (pathname.endsWith('/skip')) return update(id, { nextDate: '2099-01-01' })
    if (pathname.endsWith('/active')) return update(id, { active: false })
    if (request.method === 'PUT') return update(id, request.body as Partial<RecurringTransaction>)
    return rule
  })
}
