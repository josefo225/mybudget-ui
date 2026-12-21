import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { NEXT_STATUS } from '../transactions/transactionStatuses.ts'
import type { Transaction } from '../transactions/types.ts'
import type { transferAction } from './transferRoute.ts'
import type { Transfer } from './types.ts'

type SideStatusProps = {
  /** "From" or "To", with the account. */
  label: string
  transaction: Transaction
}

/** One side's next status, in the same flow as a transaction (planned → pending → reconciled → pending). */
function SideStatus({ label, transaction }: SideStatusProps) {
  const fetcher = useFetcher<typeof transferAction>({ key: `transfer-status-${transaction.id}` })
  const next = NEXT_STATUS[transaction.status]
  const result = fetcher.data
  return (
    <div>
      <fetcher.Form method="post" className={page.inlineForm}>
        <input type="hidden" name="intent" value="status" />
        <input type="hidden" name="transactionId" value={transaction.id} />
        <input type="hidden" name="version" value={transaction.version} />
        {next && <input type="hidden" name="status" value={next.status} />}
        <span>{label}</span>
        {next && (
          <button type="submit" disabled={fetcher.state !== 'idle'}>
            <Icon name="check" />
            {t(next.label)}
          </button>
        )}
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && <output className={page.saved}>{t('transaction.statusSaved')}</output>}
    </div>
  )
}

type TransferStatusFormProps = {
  transfer: Transfer
}

/** Each side's status changes on its own (the API's rule), with the next step of the flow. */
export function TransferStatusForm({ transfer }: TransferStatusFormProps) {
  const { from, to } = transfer
  return (
    <section aria-labelledby="transfer-status" className={page.card}>
      <h2 id="transfer-status">
        <Icon name="check" />
        {t('transaction.statusTitle')}
      </h2>
      <SideStatus label={t('transfer.sideFrom', { name: from.account.name })} transaction={from} />
      <SideStatus label={t('transfer.sideTo', { name: to.account.name })} transaction={to} />
    </section>
  )
}
