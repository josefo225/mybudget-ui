import type { FetcherWithComponents } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { formatDate } from '../money/format.ts'
import type { bulkStatusAction } from './bulkStatusRoute.ts'
import { NEXT_STATUS, STATUS_LABELS } from './transactionStatuses.ts'
import styles from './TransactionTable.module.css'
import type { Transaction, TransactionStatus } from './types.ts'

/** The statuses the selection can move to, in the flow's order. */
const TARGETS: TransactionStatus[] = ['PENDING', 'RECONCILED']

type BulkStatusBarProps = {
  /** The rows selected, in the list's order. */
  selected: Transaction[]
  /** Every row on the page, to name the one an error is about. */
  transactions: Transaction[]
  fetcher: FetcherWithComponents<Awaited<ReturnType<typeof bulkStatusAction>>>
  /** Called when a change is sent: the selection is done. */
  onSend: () => void
}

/**
 * Above the transactions table: one button per change the selected rows allow, with the same flow
 * as one transaction (planned and reconciled → pending, pending → reconciled), each sending only
 * its rows in one request. Then what was saved, or the error (naming the transaction it is about).
 */
export function BulkStatusBar({ selected, transactions, fetcher, onSend }: BulkStatusBarProps) {
  const result = fetcher.data
  const saving = fetcher.state !== 'idle'
  const errorAbout =
    result?.status === 'error' ? transactions.find(({ id }) => id === result.error.args.id) : undefined

  function send(target: TransactionStatus, rows: Transaction[]) {
    const form = new FormData()
    form.set('status', target)
    for (const row of rows) {
      form.append('transaction', `${row.id}:${row.version}`)
    }
    void fetcher.submit(form, { method: 'post' })
    onSend()
  }

  return (
    <div className={styles.bulk}>
      {selected.length > 0 && (
        <div className={styles.bulkButtons}>
          <span>{t('transactions.bulk.selected', { count: selected.length })}</span>
          {TARGETS.map((target) => {
            const rows = selected.filter(({ status }) => NEXT_STATUS[status]?.status === target)
            return (
              rows.length > 0 && (
                <button key={target} type="button" disabled={saving} onClick={() => send(target, rows)}>
                  {t(
                    target === 'PENDING' ? 'transactions.bulk.toPending' : 'transactions.bulk.toReconciled',
                    {
                      count: rows.length,
                    },
                  )}
                </button>
              )
            )
          })}
        </div>
      )}
      {result?.status === 'saved' && !saving && (
        <output className={page.saved}>
          {t('transactions.bulk.saved', {
            count: result.data.count,
            status: t(STATUS_LABELS[result.data.status]),
          })}
        </output>
      )}
      {result?.status === 'error' && !saving && (
        <>
          <ErrorMessage error={result.error} />
          {errorAbout && (
            <p className={page.hint}>
              {t('transactions.bulk.errorAbout', {
                description: errorAbout.description,
                date: formatDate(errorAbout.date),
              })}
            </p>
          )}
        </>
      )}
    </div>
  )
}
