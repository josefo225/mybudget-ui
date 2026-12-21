import type { Currency } from '../currencies/types.ts'

/** The kinds of account (docs/mybudget-api.md, Accounts). */
export type AccountType = 'BANK' | 'CREDIT_CARD' | 'CASH'

/** An account as the API answers it (`AccountResponse`). */
export type Account = {
  id: number
  name: string
  currency: Currency
  accountType: AccountType
  /** Null for cash and when not given. */
  bank: string | null
  active: boolean
  version: number
  /** Computed by the backend, in the account's currency, rounded to the user's amountDecimals. */
  balance: string
}
