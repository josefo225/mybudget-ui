import { Form, useSearchParams, useSubmit } from 'react-router'
import { includesPlanned } from '../accounts/accountsLoader.ts'
import type { Account } from '../accounts/types.ts'
import { Icon } from '../components/Icon.tsx'
import styles from '../components/ListPage.module.css'
import { t } from '../i18n/t.ts'
import { includesClosed } from './expensesLoader.ts'

type ExpensesFiltersProps = {
  accounts: Account[]
  dateFrom: string
  dateTo: string
}

/**
 * The report's dates (applied with the button), account, planned transactions and closed accounts
 * (at once). Closed accounts are offered only when they count (or one is already chosen).
 */
export function ExpensesFilters({ accounts, dateFrom, dateTo }: ExpensesFiltersProps) {
  const [searchParams] = useSearchParams()
  const submit = useSubmit()
  const chosen = searchParams.get('accountId') ?? ''
  const withClosed = includesClosed(searchParams)
  const offered = accounts.filter((account) => account.active || withClosed || String(account.id) === chosen)

  return (
    <search aria-label={t('expenses.filters')}>
      <Form method="get" className={styles.filters}>
        <label>
          {t('expenses.dateFrom')}
          <input type="date" name="dateFrom" required defaultValue={dateFrom} />
        </label>
        <label>
          {t('expenses.dateTo')}
          <input type="date" name="dateTo" required defaultValue={dateTo} />
        </label>
        <label>
          {t('expenses.account')}
          <select
            name="accountId"
            defaultValue={chosen}
            onChange={(event) => submit(event.currentTarget.form)}
          >
            <option value="">{t('expenses.allAccounts')}</option>
            {offered.map((account) => (
              <option key={account.id} value={account.id}>
                {account.active
                  ? t('newTransaction.accountOption', { name: account.name, code: account.currency.code })
                  : t('transactions.filter.closed', { name: account.name })}
              </option>
            ))}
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
          {t('expenses.includePlanned')}
        </label>
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            name="includeInactive"
            value="true"
            defaultChecked={withClosed}
            onChange={(event) => submit(event.currentTarget.form)}
          />
          {t('expenses.includeClosed')}
        </label>
        <button type="submit">
          <Icon name="search" />
          {t('expenses.show')}
        </button>
      </Form>
    </search>
  )
}
