import type { Flow } from '../money/types.ts'

/** How long a budget's period lasts from the start date the user picks. */
export type BudgetPeriod = 'WEEKLY' | 'MONTHLY' | 'YEARLY'

/** Where a budget (or one of its categories) stands against the planned amount. */
export type BudgetStatus = 'UNDER' | 'AT' | 'OVER'

/** The category a budget line is for, as the API names it. */
type BudgetCategoryRef = { id: number; name: string }

/** One line of a budget: a category, money to receive (`INFLOW`) or to spend, and its planned amount. */
export type BudgetCategory = {
  category: BudgetCategoryRef
  type: Flow
  amount: string
}

/** A budget as the API answers it (`BudgetResponse`); categories sorted by name. */
export type Budget = {
  id: number
  name: string
  period: BudgetPeriod
  active: boolean
  version: number
  /** The planned money in, money out and what should be left (in − out), calculated by the backend. */
  totalInflow: string
  totalOutflow: string
  balance: string
  categories: BudgetCategory[]
}

/** One category's progress (`GET /budgets/{id}/progress`). */
export type BudgetCategoryProgress = {
  category: BudgetCategoryRef
  type: Flow
  planned: string
  /** What was spent (`OUTFLOW`) or received (`INFLOW`), net: it can be negative. */
  actual: string
  /** Negative when over the planned amount. */
  remaining: string
  status: BudgetStatus
}

/** The money in or money out total of a budget's progress. */
export type BudgetFlowTotal = {
  planned: string
  actual: string
  remaining: string
  status: BudgetStatus
}

/** A budget checked for the period that starts on `startDate` (`endDate` included). */
export type BudgetProgress = {
  id: number
  name: string
  period: BudgetPeriod
  startDate: string
  endDate: string
  /** Null when the budget has no categories of that type. */
  inflow: BudgetFlowTotal | null
  outflow: BudgetFlowTotal | null
  /** What should be left and what is left (in − out). */
  balance: { planned: string; actual: string }
  categories: BudgetCategoryProgress[]
}
