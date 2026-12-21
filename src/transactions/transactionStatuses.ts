import type { MessageKey } from '../i18n/t.ts'
import type { TransactionStatus } from './types.ts'

/**
 * The statuses a user can choose (filter, new transaction, status change), in order. Not INITIAL:
 * an initial balance is set from its account page, and its status never changes.
 */
export const CHOOSABLE_STATUSES: TransactionStatus[] = ['PROJECTED', 'PENDING', 'RECONCILED']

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

/**
 * The one change each status offers, in the owner's flow: planned → pending → reconciled, and
 * reconciled back to pending (to edit it). The API allows others; the UI offers only these.
 */
export const NEXT_STATUS: Partial<
  Record<TransactionStatus, { status: TransactionStatus; label: MessageKey }>
> = {
  PROJECTED: { status: 'PENDING', label: 'transaction.next.PROJECTED' },
  PENDING: { status: 'RECONCILED', label: 'transaction.next.PENDING' },
  RECONCILED: { status: 'PENDING', label: 'transaction.next.RECONCILED' },
}
