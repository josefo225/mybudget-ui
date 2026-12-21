import type { Currency } from '../currencies/types.ts'
import type { Flow } from '../money/types.ts'

/** A transaction's status (docs/mybudget-api.md, Domain rules). */
export type TransactionStatus = 'INITIAL' | 'PROJECTED' | 'PENDING' | 'RECONCILED'

/** A transaction as the API answers it (`TransactionResponse`). */
export type Transaction = {
  id: number
  /** Date only, `YYYY-MM-DD`: never pass it through `new Date()`. */
  date: string
  account: { id: number; name: string; currency: Currency }
  description: string
  type: Flow
  /** Always positive: `type` gives the sign. Exact from `GET /{id}`, rounded in lists. */
  amount: string
  exchangeRate: string
  /** `amount × exchangeRate` in the base currency, computed by the backend. */
  baseAmount: string
  /** Null when not categorized. */
  category: { id: number; name: string } | null
  status: TransactionStatus
  bankDate: string | null
  bankReference: string | null
  bankDescription: string | null
  /** The other side of a transfer, or null for a normal transaction. */
  transferTransactionId: number | null
  version: number
}
