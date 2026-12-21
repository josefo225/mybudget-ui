import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { backState } from '../components/backTo.ts'
import { Icon } from '../components/Icon.tsx'
import { EmptyState } from '../components/EmptyState.tsx'
import { activeFilter } from '../components/listParams.ts'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { AccountFilters } from './AccountFilters.tsx'
import { includesPlanned, type accountsLoader } from './accountsLoader.ts'
import { AccountTable } from './AccountTable.tsx'

/** The first screen: the user's accounts with their balances, filtered, sorted and paged by the URL. */
export function AccountsPage() {
  const { accounts, currencies } = useLoaderData<typeof accountsLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const title = t('accounts.title')
  // The default view (open accounts, no name) has its own empty message.
  const filtered = Boolean(searchParams.get('name')) || activeFilter(searchParams) !== 'true'

  return (
    <>
      <title>{pageTitle(title)}</title>
      <div className={listStyles.titleRow}>
        <h1>{title}</h1>
        <Link to="/accounts/new" state={backState(location)} className={page.actionLink}>
          <Icon name="plus" />
          {t('accounts.new')}
        </Link>
      </div>
      {/* A new URL (search, clear) resets the form to its values. */}
      <AccountFilters key={searchParams.toString()} />
      {accounts.content.length > 0 ? (
        <>
          <p className={page.hint}>
            {includesPlanned(searchParams) ? t('accounts.balance.withPlanned') : t('accounts.balance.now')}
          </p>
          <AccountTable accounts={accounts.content} currencies={currencies} title={title} />
        </>
      ) : (
        <EmptyState text={filtered ? t('accounts.empty.filtered') : t('accounts.empty.none')} />
      )}
      <Pagination page={accounts.page} />
    </>
  )
}
