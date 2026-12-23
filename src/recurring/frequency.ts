import type { MessageKey } from '../i18n/t.ts'
import type { Frequency } from './types.ts'

export const FREQUENCIES: Frequency[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY']

export const FREQUENCY_LABELS: Record<Frequency, MessageKey> = {
  DAILY: 'recurring.frequency.DAILY',
  WEEKLY: 'recurring.frequency.WEEKLY',
  MONTHLY: 'recurring.frequency.MONTHLY',
  YEARLY: 'recurring.frequency.YEARLY',
}
