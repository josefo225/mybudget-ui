import { Form, Link, useSearchParams, useSubmit } from 'react-router'
import { Icon } from '../components/Icon.tsx'
import { activeFilter } from '../components/listParams.ts'
import styles from '../components/ListPage.module.css'
import { t } from '../i18n/t.ts'
import { includesPlanned } from './accountsLoader.ts'

/** Filters as a GET form: searching puts them in the URL and starts again at the first page. */
export function AccountFilters() {
  const [searchParams] = useSearchParams()
  const submit = useSubmit()
  const sort = searchParams.get('sort')
  const size = searchParams.get('size')

  return (
    <search aria-label={t('accounts.filters')}>
      <Form method="get" className={styles.filters}>
        {sort && <input type="hidden" name="sort" value={sort} />}
        {size && <input type="hidden" name="size" value={size} />}
        <label>
          {t('accounts.filter.name')}
          <input type="search" name="name" defaultValue={searchParams.get('name') ?? ''} />
        </label>
        <label>
          {t('accounts.filter.status')}
          {/* Changing it searches at once (with the name as it is typed). */}
          <select
            name="active"
            defaultValue={activeFilter(searchParams)}
            onChange={(event) => submit(event.currentTarget.form)}
          >
            <option value="true">{t('accounts.filter.openOnly')}</option>
            <option value="false">{t('accounts.filter.closedOnly')}</option>
            <option value="any">{t('accounts.filter.any')}</option>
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
        <button type="submit">
          <Icon name="search" />
          {t('accounts.search')}
        </button>
        <Link to="/accounts">{t('accounts.clear')}</Link>
      </Form>
    </search>
  )
}
