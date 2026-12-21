import { useId, useState } from 'react'
import { Form, useActionData, useLoaderData, useLocation, useNavigation } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { backToFrom } from '../components/backTo.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { newTransactionAction, newTransactionLoader } from './newTransactionRoute.ts'
import { TransactionFields } from './TransactionFields.tsx'
import { CHOOSABLE_STATUSES, STATUS_LABELS } from './transactionStatuses.ts'

/** Records a transaction: in the account chosen, or in the account the page is fixed to. */
export function NewTransactionPage() {
  const { accounts, fixedAccount, categories, baseCurrency, amountDecimals, accountId, today } =
    useLoaderData<typeof newTransactionLoader>()
  const result = useActionData<typeof newTransactionAction>()
  const navigation = useNavigation()
  const location = useLocation()
  // Where saving returns: the list the form was opened from, or the one it belongs to.
  const listPath = fixedAccount ? `/accounts/${fixedAccount.id}/transactions` : '/transactions'
  const returnTo = backToFrom(location.state) ?? listPath
  // One key for this user action, made when the form appears and sent on every retry of it, so a
  // repeated submit never records the transaction twice (CLAUDE.md, API calls: idempotency).
  const [idempotencyKey] = useState(() => crypto.randomUUID())
  // The chosen account decides the amount's currency and whether an exchange rate is asked.
  const [chosenId, setChosenId] = useState(accountId === null ? '' : String(accountId))
  const chosen = fixedAccount ?? accounts.find(({ id }) => String(id) === chosenId)
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const ids = { account: useId(), accountError: useId(), status: useId(), statusError: useId() }
  const title = t('newTransaction.title')
  const code = chosen?.currency.code

  return (
    <>
      <title>{pageTitle(title, t('transactions.title'))}</title>
      {fixedAccount ? (
        <BackLink
          to={`/accounts/${fixedAccount.id}/transactions`}
          label={t('accountTransactions.backToList', { name: fixedAccount.name })}
        />
      ) : (
        <BackLink to="/transactions" label={t('transactions.back')} />
      )}
      <h1>{title}</h1>
      <Form method="post" className={page.stackedForm}>
        <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
        <input type="hidden" name="returnTo" value={returnTo} />
        {fixedAccount ? (
          <div className={page.field}>
            <span id={ids.account}>{t('transaction.account')}</span>
            <input type="hidden" name="accountId" value={fixedAccount.id} />
            <span aria-labelledby={ids.account} className={page.accountLabel}>
              {t('accountTransactions.label', { name: fixedAccount.name, code: fixedAccount.currency.code })}
            </span>
            <FieldError id={ids.accountError} error={errors.accountId} />
          </div>
        ) : (
          <div className={page.field}>
            <label htmlFor={ids.account}>{t('transaction.account')}</label>
            <select
              id={ids.account}
              name="accountId"
              required
              value={chosenId}
              onChange={(event) => setChosenId(event.currentTarget.value)}
              aria-invalid={errors.accountId ? true : undefined}
              aria-describedby={errors.accountId ? ids.accountError : undefined}
            >
              <option value="" disabled>
                {t('newTransaction.chooseAccount')}
              </option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {t('newTransaction.accountOption', { name: account.name, code: account.currency.code })}
                </option>
              ))}
            </select>
            <FieldError id={ids.accountError} error={errors.accountId} />
          </div>
        )}
        <TransactionFields
          errors={errors}
          initial={{ date: today }}
          currencyCode={code ?? '—'}
          rateTo={code && code !== baseCurrency ? baseCurrency : null}
          baseDecimals={amountDecimals}
          categories={categories}
        />
        <div className={page.field}>
          <label htmlFor={ids.status}>{t('transaction.status')}</label>
          <select
            id={ids.status}
            name="status"
            required
            defaultValue="PENDING"
            aria-invalid={errors.status ? true : undefined}
            aria-describedby={errors.status ? ids.statusError : undefined}
          >
            {CHOOSABLE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(STATUS_LABELS[status])}
              </option>
            ))}
          </select>
          <FieldError id={ids.statusError} error={errors.status} />
        </div>
        <div>
          <button type="submit" disabled={navigation.state !== 'idle'}>
            <Icon name="plus" />
            {t('newTransaction.submit')}
          </button>
        </div>
      </Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </>
  )
}
