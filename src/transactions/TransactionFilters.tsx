import { useRef } from 'react'
import { Form, Link, useSearchParams, useSubmit, type SubmitFunction } from 'react-router'
import type { Account } from '../accounts/types.ts'
import { CategorySearchField } from '../categories/CategorySearchField.tsx'
import { pathLabel, placeAll } from '../categories/tree.ts'
import type { CategoryNode } from '../categories/types.ts'
import { Icon } from '../components/Icon.tsx'
import styles from '../components/ListPage.module.css'
import { t } from '../i18n/t.ts'
import { CHOOSABLE_STATUSES, STATUS_LABELS } from './transactionStatuses.ts'

type TransactionFiltersProps = {
  /** The account filter's choices; null when the account is fixed (one account's transactions). */
  accounts: Account[] | null
  /** Offers to list the initial balance too (one account's transactions). */
  withInitial?: boolean
  /** Where "Clear filters" goes: the list without filters. */
  clearTo: string
  categories: CategoryNode[]
}

/** Submits the filters form at once (a select or checkbox changed); empty values stay out of the URL. */
function submitAtOnce(submit: SubmitFunction, form: HTMLFormElement | null) {
  if (form) {
    submit(filterParams(form))
  }
}

/**
 * The form's values for the URL: without the empty ones (each filter's default is left out), without
 * the category's name (its id is the filter), and without a category when only uncategorized
 * transactions are asked (together they match nothing).
 */
function filterParams(form: HTMLFormElement): URLSearchParams {
  const params = new URLSearchParams()
  for (const [name, value] of new FormData(form)) {
    if (typeof value === 'string' && value !== '') {
      params.append(name, value)
    }
  }
  params.delete('categoryName')
  if (params.has('uncategorized')) {
    params.delete('categoryId')
  }
  return params
}

/**
 * Filters as a GET form: searching puts them in the URL and starts again at the first page.
 * Selects, the checkbox and picking a category search at once; the description and dates wait for
 * Search.
 */
export function TransactionFilters({
  accounts,
  withInitial = false,
  clearTo,
  categories,
}: TransactionFiltersProps) {
  const [searchParams] = useSearchParams()
  const submit = useSubmit()
  const size = searchParams.get('size')
  const uncategorized = searchParams.get('uncategorized') === 'true'
  const value = (name: string) => searchParams.get(name) ?? ''
  const formRef = useRef<HTMLFormElement>(null)
  const categoryId = value('categoryId')
  const options = placeAll(categories).map(({ node, path }) => ({
    id: node.id,
    name: node.name,
    label: node.active ? pathLabel(path) : t('transactions.filter.closed', { name: pathLabel(path) }),
  }))
  // The category the field holds now ("" for none), as the form would send it.
  const chosenNow = () => {
    const field = formRef.current?.elements.namedItem('categoryId')
    return field instanceof HTMLInputElement && !field.disabled ? field.value : ''
  }

  return (
    <search aria-label={t('transactions.filters')}>
      <Form
        ref={formRef}
        method="get"
        className={styles.filters}
        onSubmit={(event) => {
          event.preventDefault()
          submitAtOnce(submit, event.currentTarget)
        }}
      >
        {size && <input type="hidden" name="size" value={size} />}
        {accounts && (
          <label>
            {t('transactions.filter.account')}
            <select
              name="accountId"
              defaultValue={value('accountId')}
              onChange={(event) => submitAtOnce(submit, event.currentTarget.form)}
            >
              <option value="">{t('transactions.filter.anyAccount')}</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.active ? account.name : t('transactions.filter.closed', { name: account.name })}
                </option>
              ))}
            </select>
          </label>
        )}
        {/*
          Searches at once when a category without subcategories is picked or the field is emptied;
          one with subcategories (its path may go on) when leaving the field. Not while typing: a new
          URL starts the form again. Uncategorized: no category to choose (a disabled field isn't sent).
        */}
        <CategorySearchField
          label={t('transactions.filter.category')}
          options={options}
          initialId={categoryId ? Number(categoryId) : null}
          disabled={uncategorized}
          error={undefined}
          onChoose={(id, typed) => {
            const done =
              id === null ? typed === '' : !options.some(({ label }) => label.startsWith(`${typed} › `))
            if (done && chosenNow() !== categoryId) {
              submitAtOnce(submit, formRef.current)
            }
          }}
          onBlur={() => {
            if (chosenNow() !== categoryId) {
              submitAtOnce(submit, formRef.current)
            }
          }}
        />
        <label>
          {t('transactions.filter.type')}
          <select
            name="type"
            defaultValue={value('type')}
            onChange={(event) => submitAtOnce(submit, event.currentTarget.form)}
          >
            <option value="">{t('transactions.filter.anyType')}</option>
            <option value="INFLOW">{t('transaction.type.INFLOW')}</option>
            <option value="OUTFLOW">{t('transaction.type.OUTFLOW')}</option>
          </select>
        </label>
        <label>
          {t('transactions.filter.status')}
          <select
            name="status"
            defaultValue={value('status')}
            onChange={(event) => submitAtOnce(submit, event.currentTarget.form)}
          >
            <option value="">{t('transactions.filter.anyStatus')}</option>
            {CHOOSABLE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t(STATUS_LABELS[status])}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('transactions.filter.dateFrom')}
          <input type="date" name="dateFrom" defaultValue={value('dateFrom')} />
        </label>
        <label>
          {t('transactions.filter.dateTo')}
          <input type="date" name="dateTo" defaultValue={value('dateTo')} />
        </label>
        {/* Second row: the text search, uncategorized, and the buttons. */}
        <div className={styles.rowEnd} />
        <label>
          {t('transactions.filter.description')}
          <input type="search" name="description" defaultValue={value('description')} />
        </label>
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            name="uncategorized"
            value="true"
            defaultChecked={uncategorized}
            onChange={(event) => submitAtOnce(submit, event.currentTarget.form)}
          />
          {t('transactions.filter.uncategorized')}
        </label>
        {withInitial && (
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              name="includeInitial"
              value="true"
              defaultChecked={searchParams.get('includeInitial') === 'true'}
              onChange={(event) => submitAtOnce(submit, event.currentTarget.form)}
            />
            {t('transactions.filter.initial')}
          </label>
        )}
        <button type="submit">
          <Icon name="search" />
          {t('transactions.search')}
        </button>
        <Link to={clearTo}>{t('transactions.clear')}</Link>
      </Form>
    </search>
  )
}
