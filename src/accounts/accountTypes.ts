import type { MessageKey } from '../i18n/t.ts'
import type { AccountType } from './types.ts'

/** The translation key of each account type's name. */
export const ACCOUNT_TYPE_LABELS: Record<AccountType, MessageKey> = {
  BANK: 'account.type.BANK',
  CREDIT_CARD: 'account.type.CREDIT_CARD',
  CASH: 'account.type.CASH',
}

/** The account types, in the order a form offers them. */
export const ACCOUNT_TYPES: AccountType[] = ['BANK', 'CREDIT_CARD', 'CASH']
