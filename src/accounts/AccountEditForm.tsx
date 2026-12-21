import { useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { AccountFields } from './AccountFields.tsx'
import type { accountAction } from './accountRoute.ts'
import type { Account } from './types.ts'

type AccountEditFormProps = {
  account: Account
}

/** The editable values as a key: compared as text, since a reload gives new objects. */
function editKey(name: unknown, accountType: unknown, bank: unknown): string {
  return JSON.stringify([name, accountType, bank])
}

/** Edits the account's name, type and bank (the currency never changes), sending its version. */
export function AccountEditForm({ account }: AccountEditFormProps) {
  // Keyed: the result stays when the form is renewed after the reload.
  const fetcher = useFetcher<typeof accountAction>({ key: `account-edit-${account.id}` })
  const savedValues = editKey(account.name, account.accountType, account.bank ?? '')
  // The saved values (and version) the user changed: new ones (the form starts again) have none.
  const savedKey = `${account.version}:${savedValues}`
  const [changedFrom, setChangedFrom] = useState<string | null>(null)
  const changed = changedFrom === savedKey
  const result = fetcher.data
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}

  // Save is only useful once a value differs from the saved one.
  function handleChange(event: FormEvent<HTMLFormElement>) {
    const form = new FormData(event.currentTarget)
    const differs = editKey(form.get('name'), form.get('accountType'), form.get('bank')) !== savedValues
    setChangedFrom(differs ? savedKey : null)
  }

  return (
    <section aria-labelledby="account-edit" className={page.card}>
      <h2 id="account-edit">
        <Icon name="edit" />
        {t('account.edit.title')}
      </h2>
      {/* A new version (saved here or elsewhere) shows the values as they are now. */}
      <fetcher.Form method="post" key={savedKey} onChange={handleChange} className={page.stackedForm}>
        <input type="hidden" name="intent" value="edit" />
        <input type="hidden" name="version" value={account.version} />
        <AccountFields errors={errors} initial={account} />
        <div>
          <button type="submit" disabled={!changed || fetcher.state !== 'idle'}>
            <Icon name="save" />
            {t('account.edit.submit')}
          </button>
        </div>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && <output className={page.saved}>{t('account.edit.saved')}</output>}
    </section>
  )
}
