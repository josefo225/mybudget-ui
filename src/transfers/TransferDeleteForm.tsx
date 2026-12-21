import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import type { transferAction } from './transferRoute.ts'
import type { Transfer } from './types.ts'

type TransferDeleteFormProps = {
  transfer: Transfer
  /** The list to return to after deleting (the one the page was opened from). */
  returnTo: string
}

/** Deletes both sides for good, after asking; then back to the list, which says so. */
export function TransferDeleteForm({ transfer, returnTo }: TransferDeleteFormProps) {
  const fetcher = useFetcher<typeof transferAction>({ key: `transfer-delete-${transfer.from.id}` })
  const result = fetcher.data

  return (
    <section aria-labelledby="transfer-delete" className={`${page.card} ${page.dangerZone}`}>
      <h2 id="transfer-delete">
        <Icon name="trash" />
        {t('transaction.deleteTitle')}
      </h2>
      <ConfirmButton
        label={t('transfer.delete')}
        icon="trash"
        title={t('transfer.delete.title', { description: transfer.from.description })}
        message={t('transfer.delete.text', {
          from: transfer.from.account.name,
          to: transfer.to.account.name,
        })}
        confirmLabel={t('transfer.delete')}
        disabled={fetcher.state !== 'idle'}
        onConfirm={() => fetcher.submit({ intent: 'delete', returnTo }, { method: 'post' })}
      />
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </section>
  )
}
