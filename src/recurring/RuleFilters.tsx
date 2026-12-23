import { Form, Link, useSearchParams, useSubmit } from 'react-router'
import type { Account } from '../accounts/types.ts'
import { Icon } from '../components/Icon.tsx'
import { activeFilter } from '../components/listParams.ts'
import styles from '../components/ListPage.module.css'
import { t } from '../i18n/t.ts'

type RuleFiltersProps = {
  accounts: Account[]
}

/** Filters as a GET form: the selects search at once, the description with the button. */
export function RuleFilters({ accounts }: RuleFiltersProps) {
  const [searchParams] = useSearchParams()
  const submit = useSubmit()

  return (
    <search aria-label={t('recurringRules.filters')}>
      <Form method="get" className={styles.filters}>
        <label>
          {t('recurringRules.filter.description')}
          <input type="search" name="description" defaultValue={searchParams.get('description') ?? ''} />
        </label>
        <label>
          {t('recurringRules.filter.account')}
          <select
            name="accountId"
            defaultValue={searchParams.get('accountId') ?? ''}
            onChange={(event) => submit(event.currentTarget.form)}
          >
            <option value="">{t('transactions.filter.anyAccount')}</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.active ? account.name : t('transactions.filter.closed', { name: account.name })}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('recurringRules.filter.status')}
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
          {t('recurringRules.search')}
        </button>
        <Link to="/recurring/rules">{t('categories.clear')}</Link>
      </Form>
    </search>
  )
}
