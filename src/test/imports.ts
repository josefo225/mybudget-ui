import type { Account } from '../accounts/types.ts'
import type { ImportRow } from '../imports/types.ts'
import { baseCurrencySetting, currencies, emptyPage, mockApiRequests, type ApiRequest } from './api.ts'
import { testTree } from './categories.ts'

const [crc, , usd] = currencies

export const bank: Account = {
  id: 1,
  name: 'Bank',
  currency: crc,
  accountType: 'BANK',
  bank: 'BAC',
  active: true,
  version: 0,
  balance: '0.0000',
}
export const wallet: Account = {
  ...bank,
  id: 2,
  name: 'Wallet',
  currency: usd,
  bank: null,
  accountType: 'CASH',
}

/** The preview: a movement matched to a recorded transaction, a new one and one already imported. */
export const rows: ImportRow[] = [
  {
    status: 'MATCHED',
    date: '2026-12-02',
    description: 'DLC*UBER EATS SAN JOSE',
    type: 'OUTFLOW',
    amount: '15270.0800',
    exchangeRate: null,
    category: null,
    bankReference: '120100000',
    bankDescription: 'DLC*UBER EATS SAN JOSE',
    transactionId: 7,
    matches: [
      {
        id: 7,
        date: '2026-12-01',
        description: 'Uber Eats',
        category: { id: 2, name: 'Groceries' },
        status: 'PENDING',
        transferTransactionId: null,
      },
    ],
  },
  {
    status: 'NEW',
    date: '2026-12-15',
    description: 'Salary',
    type: 'INFLOW',
    amount: '500000.0000',
    exchangeRate: null,
    category: null,
    bankReference: null,
    bankDescription: null,
    transactionId: null,
    matches: [],
  },
  {
    status: 'IMPORTED',
    date: '2026-11-30',
    description: 'SUPERMARKET',
    type: 'OUTFLOW',
    amount: '10.0000',
    exchangeRate: null,
    category: null,
    bankReference: '99',
    bankDescription: 'SUPERMARKET',
    transactionId: null,
    matches: [],
  },
]

type Answer = (request: ApiRequest) => Response | undefined

/** A fake backend for the import page and the account's transactions it returns to. */
export function mockImportBackend({ preview, save }: { preview?: Answer; save?: Answer } = {}) {
  return mockApiRequests((request) => {
    const { pathname } = request.url
    if (pathname.endsWith('/imports/preview')) return preview?.(request) ?? { rows }
    if (pathname.endsWith('/imports')) return save?.(request) ?? { created: 1, matched: 1, skipped: 0 }
    if (pathname.endsWith('/configuration')) return [baseCurrencySetting]
    if (pathname.endsWith('/currencies')) return currencies
    if (pathname.endsWith('/categories')) return testTree()
    if (pathname.endsWith('/transactions')) return emptyPage
    if (pathname.endsWith('/accounts/2')) return wallet
    return bank
  })
}
