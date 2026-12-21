import { Form, Link, useSearchParams, useSubmit } from 'react-router'
import { Icon } from '../components/Icon.tsx'
import { activeFilter } from '../components/listParams.ts'
import styles from '../components/ListPage.module.css'
import { t } from '../i18n/t.ts'

/** Filters as a GET form: searching puts them in the URL. */
export function CategoryFilters() {
  const [searchParams] = useSearchParams()
  const submit = useSubmit()

  return (
    <search aria-label={t('categories.filters')}>
      <Form method="get" className={styles.filters}>
        <label>
          {t('categories.filter.name')}
          <input type="search" name="name" defaultValue={searchParams.get('name') ?? ''} />
        </label>
        <label>
          {t('categories.filter.status')}
          {/* Changing it searches at once (with the name as it is typed). */}
          <select
            name="active"
            defaultValue={activeFilter(searchParams)}
            onChange={(event) => submit(event.currentTarget.form)}
          >
            <option value="true">{t('categories.filter.openOnly')}</option>
            <option value="false">{t('categories.filter.closedOnly')}</option>
            <option value="any">{t('categories.filter.any')}</option>
          </select>
        </label>
        <button type="submit">
          <Icon name="search" />
          {t('categories.search')}
        </button>
        <Link to="/categories">{t('categories.clear')}</Link>
      </Form>
    </search>
  )
}
