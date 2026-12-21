import { Link, useLoaderData, useLocation } from 'react-router'
import { Badge } from '../components/Badge.tsx'
import { BackLink } from '../components/BackLink.tsx'
import { backToFrom } from '../components/backTo.ts'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { Amount } from '../money/Amount.tsx'
import { formatDate, formatRate, sharesSymbol } from '../money/format.ts'
import { STATUS_LABELS, STATUS_TONES } from '../transactions/transactionStatuses.ts'
import type { Transaction } from '../transactions/types.ts'
import { TransferDeleteForm } from './TransferDeleteForm.tsx'
import { TransferEditForm } from './TransferEditForm.tsx'
import type { transferLoader } from './transferRoute.ts'
import { TransferStatusForm } from './TransferStatusForm.tsx'

/**
 * One transfer: both sides, the amounts to edit, each side's status and, last, delete. With a
 * reconciled side it can't be edited or deleted (the API refuses): the page says why instead.
 */
export function TransferPage() {
  const { transfer, currencies } = useLoaderData<typeof transferLoader>()
  const location = useLocation()
  const { from, to } = transfer
  const fromCode = from.account.currency.code
  const toCode = to.account.currency.code
  const reconciled = from.status === 'RECONCILED' || to.status === 'RECONCILED'

  // One side: its account, its amount (with the sign of its flow) and its status.
  const side = (transaction: Transaction) => (
    <>
      <Link to={`/accounts/${transaction.account.id}`}>{transaction.account.name}</Link>{' '}
      <Amount
        amount={transaction.amount}
        currency={transaction.account.currency}
        flow={transaction.type}
        withCode={sharesSymbol(transaction.account.currency, currencies)}
      />{' '}
      <Badge tone={STATUS_TONES[transaction.status]}>{t(STATUS_LABELS[transaction.status])}</Badge>
    </>
  )

  return (
    <>
      <title>{pageTitle(from.description, t('transactions.title'))}</title>
      <BackLink to="/transactions" label={t('transactions.back')} />
      <h1>{from.description}</h1>
      <dl className={page.details}>
        <dt>{t('transaction.date')}</dt>
        <dd>
          <time dateTime={from.date}>{formatDate(from.date)}</time>
        </dd>
        <dt>{t('transfer.from')}</dt>
        <dd>{side(from)}</dd>
        <dt>{t('transfer.to')}</dt>
        <dd>{side(to)}</dd>
        {fromCode !== toCode && (
          <>
            <dt>{t('transfer.rate')}</dt>
            <dd>
              {t('transfer.rateValue', { from: fromCode, rate: formatRate(transfer.rate), to: toCode })}
            </dd>
          </>
        )}
      </dl>

      {reconciled ? (
        <p className={page.hint}>{t('transfer.reconciledHint')}</p>
      ) : (
        <TransferEditForm transfer={transfer} />
      )}

      <TransferStatusForm transfer={transfer} />

      {/* Last: deleting is permanent, both sides. */}
      {!reconciled && (
        <TransferDeleteForm transfer={transfer} returnTo={backToFrom(location.state) ?? '/transactions'} />
      )}
    </>
  )
}
