import type { Currency } from '../currencies/types.ts'

/** A category of the report, with what was spent in it and everything under it. */
export type ExpenseCategory = {
  id: number
  name: string
  active: boolean
  /** Outflows − inflows, its subcategories included: never add the children up. */
  spent: string
  children: ExpenseCategory[]
}

/** `GET /reports/expenses-by-category`: the category tree for two dates, in one currency. */
export type ExpensesReport = {
  dateFrom: string
  dateTo: string
  /** The account's currency with an account filter; otherwise the base currency. */
  currency: Currency
  /** Everything, the "No category" row included. */
  total: string
  /** The "No category" row; null: don't show it. */
  uncategorized: string | null
  categories: ExpenseCategory[]
}
