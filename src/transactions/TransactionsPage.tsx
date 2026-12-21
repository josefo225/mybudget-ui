import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { backState } from '../components/backTo.ts'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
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
  const location = useLocation()
  // Filtered by one account: a new transaction starts in it.
  const accountId = searchParams.get('accountId')
  const title = t('transactions.title')
  const filtered = FILTERS.some((name) => searchParams.get(name))

  return (
    <>
      <title>{pageTitle(title)}</title>
      <div className={listStyles.titleRow}>
        <h1>{title}</h1>
        <Link
          to={
            accountId ? `/transactions/new?accountId=${encodeURIComponent(accountId)}` : '/transactions/new'
          }
          state={backState(location)}
          className={page.actionLink}
        >
          <Icon name="plus" />
          {t('transactions.new')}
        </Link>
      </div>
      {/* After creating a transaction (see newTransactionAction). */}
      {searchParams.has('created') && (
        <output className={page.saved}>{t('transaction.createdMessage')}</output>
      )}
      {/* After deleting a transaction (see transactionAction). */}
      {searchParams.has('deleted') && (
        <output className={page.saved}>{t('transaction.deletedMessage')}</output>
      )}
      {/* A new URL (search, clear) resets the form to its values. */}
      <TransactionFilters
        key={searchParams.toString()}
        accounts={accounts}
        categories={categories}
        clearTo="/transactions"
      />
      {transactions.content.length > 0 ? (
        <TransactionTable transactions={transactions.content} currencies={currencies} title={title} />
      ) : (
        <EmptyState text={filtered ? t('transactions.empty.filtered') : t('transactions.empty.none')} />
      )}
      <Pagination page={transactions.page} />
    </>
  )
}
