import type { AccountType } from '../accounts/types.ts'
import styles from '../components/Amount.module.css'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { Amount } from './Amount.tsx'
import { formatAmount } from './format.ts'

type BalanceProps = {
  /** The account's balance as the backend computed it, e.g. "-320.5000". */
  balance: string
  currency: Currency
  accountType: AccountType
  withCode?: boolean
}

/**
 * An account's balance. A credit card below zero is debt: shown as the amount owed ("$320.50
 * owed"), not with a minus. Any other negative balance keeps its minus.
 */
export function Balance({ balance, currency, accountType, withCode }: BalanceProps) {
  if (accountType === 'CREDIT_CARD' && balance.startsWith('-')) {
    return (
      <span>
        <span className={`${styles.amount} ${styles.outflow}`}>
          {formatAmount(balance.slice(1), currency, { withCode })}
        </span>
        <span className={styles.note}>{t('money.owed')}</span>
      </span>
    )
  }
  return <Amount amount={balance} currency={currency} withCode={withCode} />
}
