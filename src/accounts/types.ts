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

/** An account in a group of the home page: an account plus its balance in the base currency. */
export type GroupedAccount = Account & {
  /** `balance` × the newest rate of its currency, approximate; null while that currency has no rate. */
  baseBalance: string | null
}

/** A rate the backend used to convert a group to the base currency. */
export type CurrencyRate = { currencyCode: string; rate: string }

/** A group of `GET /accounts/groups` (docs/mybudget-api.md, Account groups). */
export type AccountGroup = {
  /** By bank: the bank, or null for the accounts without one. Always null by currency. */
  bank: string | null
  /** By currency: the currency. Always null by bank. */
  currency: Currency | null
  /** By currency only: the plain sum in that currency. */
  total: string | null
  /** The converted balances' sum in the base currency, approximate; null when none could be. */
  baseTotal: string | null
  /** True when an account's currency has no rate yet, so `baseTotal` leaves it out. */
  baseTotalIncomplete: boolean
  /** The rates used, one per currency other than the base one. */
  rates: CurrencyRate[]
  accounts: GroupedAccount[]
}

/** How the home page groups the accounts. */
export type GroupBy = 'BANK' | 'CURRENCY'
