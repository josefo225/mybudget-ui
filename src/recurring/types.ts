import type { Currency } from '../currencies/types.ts'
import type { Flow } from '../money/types.ts'

/** How often a rule repeats, counted from its start date. */
export type Frequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'

/** A recurring transaction rule as the API answers it (`RecurringTransactionResponse`). */
export type RecurringTransaction = {
  id: number
  account: { id: number; name: string; currency: Currency }
  description: string
  type: Flow
  /** Always positive: `type` gives the sign. Exact from `GET /{id}`, rounded in lists. */
  amount: string
  /** Null when not categorized. */
  category: { id: number; name: string } | null
  frequency: Frequency
  startDate: string
  /** Null: it repeats until it is closed. */
  endDate: string | null
  /** The date the next save or skip is for; null once past the end date ("Finished"). */
  nextDate: string | null
  active: boolean
  version: number
}
