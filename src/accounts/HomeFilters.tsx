import { Form, useSearchParams, useSubmit } from 'react-router'
import styles from '../components/ListPage.module.css'
import { t } from '../i18n/t.ts'
import { includesPlanned } from './accountsLoader.ts'
import { groupBy } from './homeLoader.ts'

/** How the home page groups the accounts and whether balances include planned transactions. */
export function HomeFilters() {
  const [searchParams] = useSearchParams()
  const submit = useSubmit()

  return (
    <search aria-label={t('home.filters')}>
      {/* Each choice applies at once: there is nothing to type. */}
      <Form method="get" className={styles.filters}>
        <label>
          {t('home.groupBy')}
          <select
            name="by"
            defaultValue={groupBy(searchParams)}
            onChange={(event) => submit(event.currentTarget.form)}
          >
            <option value="BANK">{t('home.groupBy.bank')}</option>
            <option value="CURRENCY">{t('home.groupBy.currency')}</option>
          </select>
        </label>
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            name="includeProjected"
            value="true"
            defaultChecked={includesPlanned(searchParams)}
            onChange={(event) => submit(event.currentTarget.form)}
          />
          {t('accounts.filter.includePlanned')}
        </label>
      </Form>
    </search>
  )
}
