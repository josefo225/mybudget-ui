import { useId, useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { TransferAmountFields } from './TransferAmountFields.tsx'
import { editKey, savedEditKey, transferEdits } from './transferForm.ts'
import type { transferAction } from './transferRoute.ts'
import type { Transfer } from './types.ts'

type TransferEditFormProps = {
  transfer: Transfer
}

/** Edits the date, description and amounts (on both sides), sending both sides' versions. */
export function TransferEditForm({ transfer }: TransferEditFormProps) {
  const { from, to } = transfer
  // Keyed: the result stays when the form is renewed after the reload.
  const fetcher = useFetcher<typeof transferAction>({ key: `transfer-edit-${from.id}` })
  const ids = { date: useId(), dateError: useId(), description: useId(), descriptionError: useId() }
  const savedValues = savedEditKey(transfer)
  // The saved values (and versions) the user changed: new ones (the form starts again) have none.
  const savedKey = `${from.version}-${to.version}:${savedValues}`
  const [changedFrom, setChangedFrom] = useState<string | null>(null)
  const changed = changedFrom === savedKey
  const result = fetcher.data
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}

  // Save is only useful once a value differs from the saved one.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    const differs = editKey(transferEdits(new FormData(event.currentTarget))) !== savedValues
    setChangedFrom(differs ? savedKey : null)
  }

  return (
    <section aria-labelledby="transfer-edit" className={page.card}>
      <h2 id="transfer-edit">
        <Icon name="edit" />
        {t('transfer.edit.title')}
      </h2>
      <p className={page.hint}>{t('transfer.edit.hint')}</p>
      {/* New versions (saved here or elsewhere) show the values as they are now. */}
      <fetcher.Form method="post" key={savedKey} onChange={handleChange} className={page.stackedForm}>
        <input type="hidden" name="intent" value="edit" />
        <input type="hidden" name="fromVersion" value={from.version} />
        <input type="hidden" name="toVersion" value={to.version} />
        <div className={page.field}>
          <label htmlFor={ids.date}>{t('transaction.date')}</label>
          <input
            id={ids.date}
            name="date"
            type="date"
            required
            defaultValue={from.date}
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
            defaultValue={from.description}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? ids.descriptionError : undefined}
          />
          <FieldError id={ids.descriptionError} error={errors.description} />
        </div>
        <TransferAmountFields
          errors={errors}
          fromCode={from.account.currency.code}
          toCode={to.account.currency.code}
          initial={{ fromAmount: from.amount, toAmount: to.amount }}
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
