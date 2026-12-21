import { Link, useLocation } from 'react-router'
import { backState } from '../components/backTo.ts'
import { Badge } from '../components/Badge.tsx'
import { Icon } from '../components/Icon.tsx'
import listStyles from '../components/ListPage.module.css'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { Amount } from '../money/Amount.tsx'
import { formatDate, sharesSymbol } from '../money/format.ts'
import styles from './TransactionTable.module.css'
import { STATUS_LABELS, STATUS_TONES } from './transactionStatuses.ts'
import type { Transaction } from './types.ts'

type TransactionTableProps = {
  transactions: Transaction[]
  /** Every currency, to tell which symbols are ambiguous. */
  currencies: Currency[]
  /** The page's heading, which names the table for screen readers. */
  title: string
  /** Shows the account column (left out when every row is the same account). */
  showAccount?: boolean
}

/** Transactions as the API sorts them (newest first), with sign, currency and status. */
export function TransactionTable({
  transactions,
  currencies,
  title,
  showAccount = true,
}: TransactionTableProps) {
  const location = useLocation()
  return (
    <div className={listStyles.tableScroll}>
      <table aria-label={title}>
        <thead>
          <tr>
            <th scope="col">{t('transactions.column.date')}</th>
            <th scope="col">{t('transactions.column.description')}</th>
            {showAccount && <th scope="col">{t('transactions.column.account')}</th>}
            <th scope="col">{t('transactions.column.category')}</th>
            <th scope="col">{t('transactions.column.status')}</th>
            <th scope="col" className={listStyles.numeric}>
              {t('transactions.column.amount')}
            </th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr key={transaction.id}>
              <td className={styles.date}>
                <time dateTime={transaction.date}>{formatDate(transaction.date)}</time>
              </td>
              <td>
                <Link
                  to={
                    transaction.transferTransactionId === null
                      ? `/transactions/${transaction.id}`
                      : `/transfers/${transaction.id}`
                  }
                  state={backState(location)}
                >
                  {transaction.description}
                </Link>
                {/* One side of a transfer: not income or an expense. */}
                {transaction.transferTransactionId !== null && (
                  <span className={styles.transfer}>
                    <Icon name="transfer" size={16} />
                    {transaction.type === 'OUTFLOW'
                      ? t('transactions.transferOut')
                      : t('transactions.transferIn')}
                  </span>
                )}
                {transaction.bankReference && (
                  <span className={styles.reference}>{transaction.bankReference}</span>
                )}
              </td>
              {showAccount && <td>{transaction.account.name}</td>}
              <td>{transaction.category?.name ?? '—'}</td>
              <td>
                <Badge tone={STATUS_TONES[transaction.status]}>{t(STATUS_LABELS[transaction.status])}</Badge>
              </td>
              <td className={listStyles.numeric}>
                <Amount
                  amount={transaction.amount}
                  currency={transaction.account.currency}
                  flow={transaction.type}
                  withCode={sharesSymbol(transaction.account.currency, currencies)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
