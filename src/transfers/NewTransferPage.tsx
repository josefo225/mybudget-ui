import { useId, useState } from 'react'
import { Form, useActionData, useLoaderData, useLocation, useNavigation } from 'react-router'
import type { Account } from '../accounts/types.ts'
import type { ApiFieldError } from '../api/ApiError.ts'
import { BackLink } from '../components/BackLink.tsx'
import { backToFrom } from '../components/backTo.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { CHOOSABLE_STATUSES, STATUS_LABELS } from '../transactions/transactionStatuses.ts'
import type { newTransferAction, newTransferLoader } from './newTransferRoute.ts'
import { TransferAmountFields } from './TransferAmountFields.tsx'

type AccountSelectProps = {
  name: string
  label: string
  accounts: Account[]
  value: string
  /** The account chosen on the other side: shown, but it can't be chosen here too. */
  disabledId: string
  onChange: (value: string) => void
  error: ApiFieldError | undefined
}

/** One side of the transfer: an open account, with its currency. */
function AccountSelect({ name, label, accounts, value, disabledId, onChange, error }: AccountSelectProps) {
  const ids = { select: useId(), error: useId() }
  return (
    <div className={page.field}>
      <label htmlFor={ids.select}>{label}</label>
      <select
        id={ids.select}
        name={name}
        required
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? ids.error : undefined}
      >
        <option value="" disabled>
          {t('newTransaction.chooseAccount')}
        </option>
        {accounts.map((account) => (
          <option key={account.id} value={account.id} disabled={String(account.id) === disabledId}>
            {t('newTransaction.accountOption', { name: account.name, code: account.currency.code })}
          </option>
        ))}
      </select>
      <FieldError id={ids.error} error={error} />
    </div>
  )
}

/** Moves money between two open accounts: one transfer, two linked transactions. */
export function NewTransferPage() {
  const { accounts, fromAccountId, today } = useLoaderData<typeof newTransferLoader>()
  const result = useActionData<typeof newTransferAction>()
  const navigation = useNavigation()
  const location = useLocation()
  // One key for this user action, made when the form appears and sent on every retry of it, so a
  // repeated submit never records the transfer twice (CLAUDE.md, API calls: idempotency).
  const [idempotencyKey] = useState(() => crypto.randomUUID())
  // The chosen accounts decide the amount fields (one or two) and whether the base rate is asked.
  const [fromId, setFromId] = useState(fromAccountId === null ? '' : String(fromAccountId))
  const [toId, setToId] = useState('')
  const from = accounts.find(({ id }) => String(id) === fromId)
  const to = accounts.find(({ id }) => String(id) === toId)
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const ids = {
    date: useId(),
    dateError: useId(),
    description: useId(),
    descriptionError: useId(),
    status: useId(),
  }
  const returnTo = backToFrom(location.state) ?? '/transactions'
  const title = t('newTransfer.title')

  return (
    <>
      <title>{pageTitle(title, t('transactions.title'))}</title>
      <BackLink to="/transactions" label={t('transactions.back')} />
      <h1>{title}</h1>
      <Form method="post" className={page.stackedForm}>
        <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <AccountSelect
          name="fromAccountId"
          label={t('transfer.from')}
          accounts={accounts}
          value={fromId}
          disabledId={toId}
          onChange={setFromId}
          error={errors.fromAccountId}
        />
        <AccountSelect
          name="toAccountId"
          label={t('transfer.to')}
          accounts={accounts}
          value={toId}
          disabledId={fromId}
          onChange={setToId}
          error={errors.toAccountId}
        />
        <div className={page.field}>
          <label htmlFor={ids.date}>{t('transaction.date')}</label>
          <input
            id={ids.date}
            name="date"
            type="date"
            required
            defaultValue={today}
            aria-invalid={errors.date ? true : undefined}
            aria-describedby={errors.date ? ids.dateError : undefined}
          />
          <FieldError id={ids.dateError} error={errors.date} />
        </div>
        <div className={page.field}>
          <label htmlFor={ids.description}>{t('transaction.description')}</label>
          <input
            id={ids.description}
            name="description"
            autoComplete="off"
            required
            maxLength={255}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? ids.descriptionError : undefined}
          />
          <FieldError id={ids.descriptionError} error={errors.description} />
        </div>
        {from && to ? (
          // New currencies, new fields: what was typed for the old ones doesn't apply.
          <TransferAmountFields
            key={`${from.currency.code}-${to.currency.code}`}
            errors={errors}
            fromCode={from.currency.code}
            toCode={to.currency.code}
          />
        ) : (
          <p className={page.hint}>{t('newTransfer.chooseAccountsFirst')}</p>
        )}
        <div className={page.field}>
          <label htmlFor={ids.status}>{t('transaction.status')}</label>
          <select id={ids.status} name="status" required defaultValue="PENDING">
            {CHOOSABLE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(STATUS_LABELS[status])}
              </option>
            ))}
          </select>
        </div>
        <div>
          <button type="submit" disabled={navigation.state !== 'idle' || !from || !to}>
            <Icon name="transfer" />
            {t('newTransfer.submit')}
          </button>
        </div>
      </Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </>
  )
}
