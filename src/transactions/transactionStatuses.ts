import type { MessageKey } from '../i18n/t.ts'
import type { TransactionStatus } from './types.ts'

/**
 * The statuses the transactions filter offers, in order. Not INITIAL: an initial balance is not
 * looked for among transactions (the account page shows it).
 */
export const FILTER_STATUSES: TransactionStatus[] = ['PROJECTED', 'PENDING', 'RECONCILED']

/** The translation key of each status's name. */
export const STATUS_LABELS: Record<TransactionStatus, MessageKey> = {
  INITIAL: 'transaction.status.INITIAL',
  PROJECTED: 'transaction.status.PROJECTED',
  PENDING: 'transaction.status.PENDING',
  RECONCILED: 'transaction.status.RECONCILED',
}

/** Each status's badge color (its text always says the status). */
export const STATUS_TONES: Record<TransactionStatus, 'success' | 'neutral' | 'warning' | 'info'> = {
  INITIAL: 'info',
  PROJECTED: 'warning',
  PENDING: 'neutral',
  RECONCILED: 'success',
}
