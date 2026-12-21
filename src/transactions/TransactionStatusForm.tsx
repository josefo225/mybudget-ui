import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import type { MessageKey } from '../i18n/t.ts'
import { t } from '../i18n/t.ts'
import type { transactionAction } from './transactionRoute.ts'
import type { Transaction, TransactionStatus } from './types.ts'

/**
 * The one change each status offers, in the owner's flow: planned → pending → reconciled, and
 * reconciled back to pending (to edit it). The API allows others; the UI offers only these.
 */
const NEXT_STATUS: Partial<Record<TransactionStatus, { status: TransactionStatus; label: MessageKey }>> = {
  PROJECTED: { status: 'PENDING', label: 'transaction.next.PROJECTED' },
  PENDING: { status: 'RECONCILED', label: 'transaction.next.PENDING' },
  RECONCILED: { status: 'PENDING', label: 'transaction.next.RECONCILED' },
}

type TransactionStatusFormProps = {
  transaction: Transaction
}

/** Moves the transaction to its next status, sending the version it loaded. */
export function TransactionStatusForm({ transaction }: TransactionStatusFormProps) {
  const fetcher = useFetcher<typeof transactionAction>({ key: `transaction-status-${transaction.id}` })
  const next = NEXT_STATUS[transaction.status]
  const result = fetcher.data
  if (!next) {
    return null // an initial balance: its status never changes
  }

  return (
    <section aria-labelledby="transaction-status" className={page.card}>
      <h2 id="transaction-status">
        <Icon name="check" />
        {t('transaction.statusTitle')}
      </h2>
      <fetcher.Form method="post">
        <input type="hidden" name="intent" value="status" />
        <input type="hidden" name="status" value={next.status} />
        <input type="hidden" name="version" value={transaction.version} />
        <button type="submit" disabled={fetcher.state !== 'idle'}>
          <Icon name="check" />
          {t(next.label)}
        </button>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && <output className={page.saved}>{t('transaction.statusSaved')}</output>}
    </section>
  )
}
