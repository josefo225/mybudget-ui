import { useState } from 'react'
import { useFetcher, useLoaderData } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { ImportPreviewForm } from './ImportPreviewForm.tsx'
import type { importAction, importLoader } from './importRoute.ts'

/** The most the backend reads (a bigger file is refused with 413). */
const MAX_FILE_SIZE = 1024 * 1024

/**
 * Imports an account's bank file in two steps: preview it (nothing is saved), then confirm which
 * rows to save and what each one is. The account is fixed by the address.
 */
export function ImportPage() {
  const { account, categories, baseCurrency } = useLoaderData<typeof importLoader>()
  const preview = useFetcher<typeof importAction>({ key: `import-preview-${account.id}` })
  // Each new preview starts the confirmation form again.
  const [round, setRound] = useState(0)
  // The file chosen: none yet (nothing to preview), fine, or larger than the backend reads.
  const [chosen, setChosen] = useState<'none' | 'ok' | 'tooBig'>('none')
  const result = preview.data
  const title = t('import.title')

  return (
    <>
      <title>{pageTitle(title, account.name)}</title>
      <BackLink
        to={`/accounts/${account.id}`}
        label={t('accountTransactions.back', { name: account.name })}
      />
      <h1>
        {title}{' '}
        <span className={page.accountLabel}>
          {t('accountTransactions.label', { name: account.name, code: account.currency.code })}
        </span>
      </h1>
      <preview.Form
        method="post"
        encType="multipart/form-data"
        className={page.stackedForm}
        onSubmit={() => setRound(round + 1)}
      >
        <input type="hidden" name="intent" value="preview" />
        <div className={page.field}>
          <label htmlFor="import-format">{t('import.format')}</label>
          <select id="import-format" name="format" defaultValue="BAC">
            <option value="BAC">{t('import.format.BAC')}</option>
            <option value="CUSTOM">{t('import.format.CUSTOM')}</option>
          </select>
          <p className={page.hint}>
            {t('import.format.hint')}{' '}
            <a href="/import-template.csv" download>
              {t('import.template')}
            </a>
          </p>
        </div>
        <div className={page.field}>
          <label htmlFor="import-file">{t('import.file')}</label>
          <input
            id="import-file"
            type="file"
            name="file"
            accept=".xls,.csv,text/csv,application/vnd.ms-excel"
            aria-describedby="import-file-hint"
            onChange={(event) => {
              const file = event.currentTarget.files?.[0]
              setChosen(file === undefined ? 'none' : file.size > MAX_FILE_SIZE ? 'tooBig' : 'ok')
            }}
          />
          <p id="import-file-hint" className={page.hint}>
            {chosen === 'tooBig' ? t('import.fileTooBig') : t('import.fileHint')}
          </p>
        </div>
        <div>
          <button type="submit" disabled={chosen !== 'ok' || preview.state !== 'idle'}>
            <Icon name="search" />
            {t('import.previewButton')}
          </button>
        </div>
      </preview.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && (
        <ImportPreviewForm
          key={round}
          account={account}
          rows={result.data.rows}
          categories={categories}
          rateTo={account.currency.code !== baseCurrency ? baseCurrency : null}
        />
      )}
    </>
  )
}
