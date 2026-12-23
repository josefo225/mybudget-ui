import { Form, Link, useSearchParams, useSubmit } from 'react-router'
import { Icon } from '../components/Icon.tsx'
import { activeFilter } from '../components/listParams.ts'
import styles from '../components/ListPage.module.css'
import { t } from '../i18n/t.ts'

/** Filters as a GET form: searching puts them in the URL. */
export function BudgetFilters() {
  const [searchParams] = useSearchParams()
  const submit = useSubmit()

  return (
    <search aria-label={t('budgets.filters')}>
      <Form method="get" className={styles.filters}>
        <label>
          {t('budgets.filter.name')}
          <input type="search" name="name" defaultValue={searchParams.get('name') ?? ''} />
        </label>
        <label>
          {t('budgets.filter.status')}
          {/* Changing it searches at once (with the name as it is typed). */}
          <select
            name="active"
            defaultValue={activeFilter(searchParams)}
            onChange={(event) => submit(event.currentTarget.form)}
          >
            <option value="true">{t('budgets.filter.openOnly')}</option>
            <option value="false">{t('budgets.filter.closedOnly')}</option>
            <option value="any">{t('budgets.filter.any')}</option>
          </select>
        </label>
        <button type="submit">
          <Icon name="search" />
          {t('budgets.search')}
        </button>
        <Link to="/budgets">{t('budgets.clear')}</Link>
      </Form>
    </search>
  )
}
