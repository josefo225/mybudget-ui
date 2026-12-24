import { useState } from 'react'
import { Link, useFetcher, useLocation } from 'react-router'
import { backState } from '../components/backTo.ts'
import { Badge } from '../components/Badge.tsx'
import { Icon } from '../components/Icon.tsx'
import listStyles from '../components/ListPage.module.css'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { Amount } from '../money/Amount.tsx'
import { formatDate, sharesSymbol } from '../money/format.ts'
import { BulkStatusBar } from './BulkStatusBar.tsx'
import type { bulkStatusAction } from './bulkStatusRoute.ts'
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

/**
 * Transactions as the API sorts them (newest first), with sign, currency and status. Rows can be
 * selected to change their status together (see BulkStatusBar); an initial balance's never changes.
 */
export function TransactionTable({
  transactions,
  currencies,
  title,
  showAccount = true,
}: TransactionTableProps) {
  const location = useLocation()
  const fetcher = useFetcher<typeof bulkStatusAction>()
  // The selection belongs to the rows it was made on: other rows (another page, other filters, new
  // versions after a save) start with none.
  const rowsKey = transactions.map(({ id, version }) => `${id}:${version}`).join(',')
  const [selection, setSelection] = useState<{ rowsKey: string; ids: number[] }>({ rowsKey, ids: [] })
  const ids = selection.rowsKey === rowsKey ? selection.ids : []
  const selectable = transactions.filter(({ status }) => status !== 'INITIAL')
  const allSelected = selectable.length > 0 && selectable.every(({ id }) => ids.includes(id))

  function toggle(id: number, checked: boolean) {
    setSelection({ rowsKey, ids: checked ? [...ids, id] : ids.filter((item) => item !== id) })
  }

  return (
    <>
      <BulkStatusBar
        selected={transactions.filter(({ id }) => ids.includes(id))}
        transactions={transactions}
        fetcher={fetcher}
        onSend={() => setSelection({ rowsKey, ids: [] })}
      />
      <div className={listStyles.tableScroll}>
        <table aria-label={title}>
          <thead>
            <tr>
              <th scope="col" className={styles.select}>
                <input
                  type="checkbox"
                  aria-label={t('transactions.bulk.selectAll')}
                  checked={allSelected}
                  disabled={selectable.length === 0}
                  onChange={(event) =>
                    setSelection({ rowsKey, ids: event.target.checked ? selectable.map(({ id }) => id) : [] })
                  }
                />
              </th>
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
                <td className={styles.select}>
                  {transaction.status !== 'INITIAL' && (
                    <input
                      type="checkbox"
                      aria-label={t('transactions.bulk.select', { description: transaction.description })}
                      checked={ids.includes(transaction.id)}
                      onChange={(event) => toggle(transaction.id, event.target.checked)}
                    />
                  )}
                </td>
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
                  <Badge tone={STATUS_TONES[transaction.status]}>
                    {t(STATUS_LABELS[transaction.status])}
                  </Badge>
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
    </>
  )
}
