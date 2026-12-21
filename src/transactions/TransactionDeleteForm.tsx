import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import type { transactionAction } from './transactionRoute.ts'
import type { Transaction } from './types.ts'

type TransactionDeleteFormProps = {
  transaction: Transaction
  /** The list to return to after deleting (the one the page was opened from). */
  returnTo: string
}

/** Deletes the transaction for good, after asking; then back to the list, which says so. */
export function TransactionDeleteForm({ transaction, returnTo }: TransactionDeleteFormProps) {
  const fetcher = useFetcher<typeof transactionAction>({ key: `transaction-delete-${transaction.id}` })
  const result = fetcher.data

  return (
    <section aria-labelledby="transaction-delete" className={`${page.card} ${page.dangerZone}`}>
      <h2 id="transaction-delete">
        <Icon name="trash" />
        {t('transaction.deleteTitle')}
      </h2>
      <ConfirmButton
        label={t('transaction.delete')}
        icon="trash"
        title={t('transaction.delete.title', { description: transaction.description })}
        message={t('transaction.delete.text')}
        confirmLabel={t('transaction.delete')}
        disabled={fetcher.state !== 'idle'}
        onConfirm={() => fetcher.submit({ intent: 'delete', returnTo }, { method: 'post' })}
      />
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </section>
  )
}
