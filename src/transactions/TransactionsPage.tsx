import { useLoaderData, useSearchParams } from 'react-router'
import { EmptyState } from '../components/EmptyState.tsx'
import listStyles from '../components/ListPage.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { TransactionFilters } from './TransactionFilters.tsx'
import type { transactionsLoader } from './transactionsLoader.ts'
import { TransactionTable } from './TransactionTable.tsx'

/** Filters that change what the list shows (paging and size don't). */
const FILTERS = [
  'accountId',
  'categoryId',
  'uncategorized',
  'type',
  'status',
  'dateFrom',
  'dateTo',
  'description',
]

/** Every transaction, newest first, filtered and paged by the URL. */
export function TransactionsPage() {
  const { transactions, accounts, categories, currencies } = useLoaderData<typeof transactionsLoader>()
  const [searchParams] = useSearchParams()
  const title = t('transactions.title')
  const filtered = FILTERS.some((name) => searchParams.get(name))

  return (
    <>
      <title>{pageTitle(title)}</title>
      <div className={listStyles.titleRow}>
        <h1>{title}</h1>
      </div>
      {/* A new URL (search, clear) resets the form to its values. */}
      <TransactionFilters key={searchParams.toString()} accounts={accounts} categories={categories} />
      {transactions.content.length > 0 ? (
        <TransactionTable transactions={transactions.content} currencies={currencies} title={title} />
      ) : (
        <EmptyState text={filtered ? t('transactions.empty.filtered') : t('transactions.empty.none')} />
      )}
      <Pagination page={transactions.page} />
    </>
  )
}
