import { Link, useLoaderData, useLocation } from 'react-router'
import { Badge } from '../components/Badge.tsx'
import { BackLink } from '../components/BackLink.tsx'
import { backToFrom } from '../components/backTo.ts'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { Amount } from '../money/Amount.tsx'
import { formatDate, formatRate, sharesSymbol } from '../money/format.ts'
import { TransactionDeleteForm } from './TransactionDeleteForm.tsx'
import { TransactionEditForm } from './TransactionEditForm.tsx'
import type { transactionLoader } from './transactionRoute.ts'
import { STATUS_LABELS, STATUS_TONES } from './transactionStatuses.ts'
import { TransactionStatusForm } from './TransactionStatusForm.tsx'

/** A rate of 0: a transfer side between two accounts not in the base currency has no rate. */
const NO_RATE = /^0+(\.0+)?$/

/**
 * One transaction: details, edit, status and, last, delete. A reconciled transaction or a side of
 * a transfer can't be edited or deleted here (the API refuses): the page says why instead.
 */
export function TransactionPage() {
  const { transaction, categories, baseCurrency, amountDecimals, currencies } =
    useLoaderData<typeof transactionLoader>()
  const { account } = transaction
  const inBase = account.currency.code === baseCurrency
  // Rate and base amount, unless the account is in the base currency or there is no rate.
  const withRate = !inBase && !NO_RATE.test(transaction.exchangeRate)
  const base = currencies.find(({ code }) => code === baseCurrency)
  const transfer = transaction.transferTransactionId !== null
  const reconciled = transaction.status === 'RECONCILED'
  const initial = transaction.status === 'INITIAL'
  const editable = !transfer && !reconciled
  const location = useLocation()

  return (
    <>
      <title>{pageTitle(transaction.description, t('transactions.title'))}</title>
      <BackLink to="/transactions" label={t('transactions.back')} />
      <h1>{transaction.description}</h1>
      <dl className={page.details}>
        <dt>{t('transaction.date')}</dt>
        <dd>
          <time dateTime={transaction.date}>{formatDate(transaction.date)}</time>
        </dd>
        <dt>{t('transaction.account')}</dt>
        <dd>
          <Link to={`/accounts/${account.id}`}>{account.name}</Link>
        </dd>
        <dt>{t('transaction.amount')}</dt>
        <dd>
          <Amount
            amount={transaction.amount}
            currency={account.currency}
            flow={transaction.type}
            withCode={sharesSymbol(account.currency, currencies)}
          />{' '}
          <span className={page.hint}>
            {transaction.type === 'INFLOW' ? t('transaction.type.INFLOW') : t('transaction.type.OUTFLOW')}
          </span>
        </dd>
        {withRate && (
          <>
            <dt>{t('transaction.exchangeRate')}</dt>
            <dd>{formatRate(transaction.exchangeRate)}</dd>
            <dt>{t('transaction.baseAmount')}</dt>
            <dd>
              {base ? (
                <Amount amount={transaction.baseAmount} currency={base} flow={transaction.type} />
              ) : (
                transaction.baseAmount
              )}
            </dd>
          </>
        )}
        <dt>{t('transaction.category')}</dt>
        <dd>{transaction.category?.name ?? '—'}</dd>
        <dt>{t('transaction.status')}</dt>
        <dd>
          <Badge tone={STATUS_TONES[transaction.status]}>{t(STATUS_LABELS[transaction.status])}</Badge>
        </dd>
        {transaction.bankDate && (
          <>
            <dt>{t('transaction.bankDate')}</dt>
            <dd>{formatDate(transaction.bankDate)}</dd>
          </>
        )}
        {transaction.bankReference && (
          <>
            <dt>{t('transaction.bankReference')}</dt>
            <dd>{transaction.bankReference}</dd>
          </>
        )}
        {transaction.bankDescription && (
          <>
            <dt>{t('transaction.bankDescription')}</dt>
            <dd>{transaction.bankDescription}</dd>
          </>
        )}
      </dl>

      {transfer && (
        <p className={page.hint}>
          {t('transaction.transferHint')}{' '}
          <Link to={`/transfers/${transaction.id}`}>{t('transaction.openTransfer')}</Link>
        </p>
      )}
      {reconciled && !transfer && <p className={page.hint}>{t('transaction.reconciledHint')}</p>}

      {/* First, since changing the status is the usual action. An initial balance's status never changes. */}
      {!initial && <TransactionStatusForm transaction={transaction} />}

      {editable && (
        <TransactionEditForm
          transaction={transaction}
          categories={initial ? null : categories}
          rateTo={inBase ? null : baseCurrency}
          baseDecimals={amountDecimals}
        />
      )}

      {/* Last: deleting is permanent. */}
      {editable && (
        <TransactionDeleteForm
          transaction={transaction}
          returnTo={backToFrom(location.state) ?? '/transactions'}
        />
      )}
    </>
  )
}
