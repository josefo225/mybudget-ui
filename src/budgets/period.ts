import type { MessageKey } from '../i18n/t.ts'
import type { BudgetPeriod, BudgetStatus } from './types.ts'

export const PERIODS: BudgetPeriod[] = ['WEEKLY', 'MONTHLY', 'YEARLY']

export const PERIOD_LABELS: Record<BudgetPeriod, MessageKey> = {
  WEEKLY: 'budget.period.WEEKLY',
  MONTHLY: 'budget.period.MONTHLY',
  YEARLY: 'budget.period.YEARLY',
}

export const STATUS_LABELS: Record<BudgetStatus, MessageKey> = {
  UNDER: 'budget.status.UNDER',
  AT: 'budget.status.AT',
  OVER: 'budget.status.OVER',
}

/** A status's badge color: its text always says the status too. */
export const STATUS_TONES = { UNDER: 'success', AT: 'info', OVER: 'warning' } as const

/**
 * The start date a budget's progress suggests when the user hasn't picked one: the 1st of this
 * month (monthly), January 1st (yearly) or today (weekly). Rearranges today's `YYYY-MM-DD`
 * string: a date to show, not a calculation.
 */
export function suggestedStart(period: BudgetPeriod, today: string): string {
  const [year, month] = today.split('-')
  switch (period) {
    case 'MONTHLY':
      return `${year}-${month}-01`
    case 'YEARLY':
      return `${year}-01-01`
    case 'WEEKLY':
      return today
  }
}
