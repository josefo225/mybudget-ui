import { useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import type { Account } from '../accounts/types.ts'
import { pathLabel, type PlacedCategory } from '../categories/tree.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { DecimalInput } from '../money/DecimalInput.tsx'
import type { importAction } from './importRoute.ts'
import { ImportRowItem } from './ImportRowItem.tsx'
import styles from './ImportPreviewForm.module.css'
import type { ImportRow } from './types.ts'

type ImportPreviewFormProps = {
  account: Account
  rows: ImportRow[]
  categories: PlacedCategory[]
  /** The base currency when the account's differs (one rate for the file is asked); null otherwise. */
  rateTo: string | null
}

/** The preview's rows to confirm, and the button that saves them (all or none). */
export function ImportPreviewForm({ account, rows, categories, rateTo }: ImportPreviewFormProps) {
  const fetcher = useFetcher<typeof importAction>({ key: `import-save-${account.id}` })
  const [included, setIncluded] = useState(() => rows.filter(({ status }) => status !== 'IMPORTED').length)
  const options = categories.map(({ node, path }) => ({
    id: node.id,
    name: node.name,
    label: pathLabel(path),
  }))
  const result = fetcher.data

  function countIncluded(event: FormEvent<HTMLFormElement>) {
    setIncluded(new FormData(event.currentTarget).getAll('include').length)
  }

  if (rows.length === 0) {
    return <p className={page.hint}>{t('import.noRows')}</p>
  }
  return (
    <section aria-labelledby="import-preview" className={page.card}>
      <h2 id="import-preview">
        <Icon name="check" />
        {t('import.preview.title')}
      </h2>
      <p className={page.hint}>{t('import.preview.hint')}</p>
      <p className={page.hint}>{t('import.transfersWarning')}</p>
      <fetcher.Form method="post" onChange={countIncluded}>
        <input type="hidden" name="intent" value="save" />
        {rateTo && (
          <div className={page.field}>
            <label htmlFor="import-rate">
              {t('transaction.rate', { from: account.currency.code, to: rateTo })}
            </label>
            <DecimalInput
              id="import-rate"
              name="exchangeRate"
              required
              maxDecimals={6}
              aria-describedby="import-rate-hint"
            />
            <p id="import-rate-hint" className={page.hint}>
              {t('import.rateHint')}
            </p>
          </div>
        )}
        <ol className={styles.rows}>
          {rows.map((row, index) => (
            <ImportRowItem
              // The file's order is the rows' identity: a new preview starts the whole form again.
              key={index}
              row={row}
              index={index}
              currency={account.currency}
              categories={options}
            />
          ))}
        </ol>
        <button type="submit" disabled={included === 0 || fetcher.state !== 'idle'}>
          <Icon name="save" />
          {t('import.save', { count: included })}
        </button>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </section>
  )
}
