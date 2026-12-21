import { useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import type { PlacedCategory } from '../categories/tree.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { TransactionFields } from './TransactionFields.tsx'
import { fieldsKey, savedFieldsKey, transactionFields } from './transactionForm.ts'
import type { transactionAction } from './transactionRoute.ts'
import type { Transaction } from './types.ts'

type TransactionEditFormProps = {
  transaction: Transaction
  /** The open categories; null for an initial balance (it never has one). */
  categories: PlacedCategory[] | null
  /** The base currency when the account is in another one (the rate is asked); null otherwise. */
  rateTo: string | null
  /** The decimals of a calculated base amount: the user's `amountDecimals` setting. */
  baseDecimals: number
}

/** Edits the transaction (not its account or status), sending every field and its version. */
export function TransactionEditForm({
  transaction,
  categories,
  rateTo,
  baseDecimals,
}: TransactionEditFormProps) {
  // Keyed: the result stays when the form is renewed after the reload.
  const fetcher = useFetcher<typeof transactionAction>({ key: `transaction-edit-${transaction.id}` })
  const savedValues = savedFieldsKey(transaction, rateTo !== null)
  // The saved values (and version) the user changed: new ones (the form starts again) have none.
  const savedKey = `${transaction.version}:${savedValues}`
  const [changedFrom, setChangedFrom] = useState<string | null>(null)
  const changed = changedFrom === savedKey
  const result = fetcher.data
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}

  // Save is only useful once a value differs from the saved one.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    const differs = fieldsKey(transactionFields(new FormData(event.currentTarget))) !== savedValues
    setChangedFrom(differs ? savedKey : null)
  }

  return (
    <section aria-labelledby="transaction-edit" className={page.card}>
      <h2 id="transaction-edit">
        <Icon name="edit" />
        {t('transaction.edit.title')}
      </h2>
      {/* A new version (saved here or elsewhere) shows the values as they are now. */}
      <fetcher.Form method="post" key={savedKey} onChange={handleChange} className={page.stackedForm}>
        <input type="hidden" name="intent" value="edit" />
        <input type="hidden" name="version" value={transaction.version} />
        <TransactionFields
          errors={errors}
          initial={transaction}
          currencyCode={transaction.account.currency.code}
          rateTo={rateTo}
          baseDecimals={baseDecimals}
          categories={categories}
        />
        <div>
          <button type="submit" disabled={!changed || fetcher.state !== 'idle'}>
            <Icon name="save" />
            {t('transaction.edit.submit')}
          </button>
        </div>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && <output className={page.saved}>{t('transaction.edit.saved')}</output>}
    </section>
  )
}
