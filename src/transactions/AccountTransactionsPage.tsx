import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { backState } from '../components/backTo.ts'
import { EmptyState } from '../components/EmptyState.tsx'
import { Icon } from '../components/Icon.tsx'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import type { accountTransactionsLoader } from './accountTransactionsLoader.ts'
import { ListMessages } from './ListMessages.tsx'
import { TransactionFilters } from './TransactionFilters.tsx'
import { TransactionTable } from './TransactionTable.tsx'

/** Filters that change what the list shows (paging and size don't). */
const FILTERS = [
  'categoryId',
  'uncategorized',
  'includeInitial',
  'type',
  'status',
  'dateFrom',
  'dateTo',
  'description',
]

/**
 * The transactions of one account: the account is fixed by the address and shown as a label (no
 * account filter, no account column); the other filters as on the transactions page, plus the
 * account's initial balance on request.
 */
export function AccountTransactionsPage() {
  const { account, transactions, categories, currencies } = useLoaderData<typeof accountTransactionsLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const title = t('transactions.title')
  const path = `/accounts/${account.id}/transactions`
  const filtered = FILTERS.some((name) => searchParams.get(name))

  return (
    <>
      <title>{pageTitle(title, account.name)}</title>
      <BackLink
        to={`/accounts/${account.id}`}
        label={t('accountTransactions.back', { name: account.name })}
      />
      <div className={listStyles.titleRow}>
        <h1>
          {title}{' '}
          <span className={page.accountLabel}>
            {t('accountTransactions.label', { name: account.name, code: account.currency.code })}
            {!account.active && ` ${t('account.closedTag')}`}
          </span>
        </h1>
        {account.active && (
          <>
            <Link
              to={`/accounts/${account.id}/transactions/new`}
              state={backState(location)}
              className={page.actionLink}
            >
              <Icon name="plus" />
              {t('transactions.new')}
            </Link>
            <Link
              to={`/transfers/new?fromAccountId=${account.id}`}
              state={backState(location)}
              className={page.linkButton}
            >
              <Icon name="transfer" size={20} />
              {t('transfers.new')}
            </Link>
            <Link to={`/accounts/${account.id}/import`} className={page.linkButton}>
              <Icon name="upload" size={20} />
              {t('import.link')}
            </Link>
          </>
        )}
      </div>
      {/* After saving or deleting returned here (see the actions). */}
      <ListMessages />
      {/* A new URL (search, clear) resets the form to its values. */}
      <TransactionFilters
        key={searchParams.toString()}
        accounts={null}
        withInitial
        categories={categories}
        clearTo={path}
      />
      {transactions.content.length > 0 ? (
        <TransactionTable
          transactions={transactions.content}
          currencies={currencies}
          title={title}
          showAccount={false}
        />
      ) : (
        <EmptyState text={filtered ? t('transactions.empty.filtered') : t('accountTransactions.empty')} />
      )}
      <Pagination page={transactions.page} />
    </>
  )
}
