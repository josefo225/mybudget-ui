import type { MessageKey } from '../i18n/t.ts'
import type { Flow } from '../money/types.ts'
import type { BudgetPeriod, BudgetStatus } from './types.ts'

export const PERIODS: BudgetPeriod[] = ['WEEKLY', 'MONTHLY', 'YEARLY']

export const PERIOD_LABELS: Record<BudgetPeriod, MessageKey> = {
  WEEKLY: 'budget.period.WEEKLY',
  MONTHLY: 'budget.period.MONTHLY',
  YEARLY: 'budget.period.YEARLY',
}

/** The budget line types, money out first (the usual one). */
export const FLOWS: Flow[] = ['OUTFLOW', 'INFLOW']

export const FLOW_LABELS: Record<Flow, MessageKey> = {
  INFLOW: 'budget.type.INFLOW',
  OUTFLOW: 'budget.type.OUTFLOW',
}

/** A status's text by type: going over a salary is no "over budget". */
export const STATUS_LABELS: Record<Flow, Record<BudgetStatus, MessageKey>> = {
  OUTFLOW: { UNDER: 'budget.status.UNDER', AT: 'budget.status.AT', OVER: 'budget.status.OVER' },
  INFLOW: {
    UNDER: 'budget.inflowStatus.UNDER',
    AT: 'budget.inflowStatus.AT',
    OVER: 'budget.inflowStatus.OVER',
  },
}

/**
 * A status's badge color by type: over is bad for money out and good for money in. Its text always
 * says the status too.
 */
export const STATUS_TONES = {
  OUTFLOW: { UNDER: 'success', AT: 'info', OVER: 'warning' },
  INFLOW: { UNDER: 'warning', AT: 'info', OVER: 'success' },
} as const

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
