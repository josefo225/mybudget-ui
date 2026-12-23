/** How long a budget's period lasts from the start date the user picks. */
export type BudgetPeriod = 'WEEKLY' | 'MONTHLY' | 'YEARLY'

/** Where a budget (or one of its categories) stands for the period checked. */
export type BudgetStatus = 'UNDER' | 'AT' | 'OVER'

/** The category a budget line is for, as the API names it. */
type BudgetCategoryRef = { id: number; name: string }

/** One line of a budget: a category and its planned amount (in the base currency). */
export type BudgetCategory = {
  category: BudgetCategoryRef
  amount: string
}

/** A budget as the API answers it (`BudgetResponse`); categories sorted by name. */
export type Budget = {
  id: number
  name: string
  period: BudgetPeriod
  active: boolean
  version: number
  /** The sum of the planned amounts, calculated by the backend. */
  total: string
  categories: BudgetCategory[]
}

/** One category's progress (`GET /budgets/{id}/progress`). */
export type BudgetCategoryProgress = {
  category: BudgetCategoryRef
  planned: string
  /** Outflows minus inflows: negative after refunds. */
  spent: string
  /** Negative when over budget. */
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
  planned: string
  spent: string
  remaining: string
  status: BudgetStatus
  categories: BudgetCategoryProgress[]
}
