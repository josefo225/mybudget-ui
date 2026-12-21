import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { backState } from '../components/backTo.ts'
import { EmptyState } from '../components/EmptyState.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { AccountGroupCard } from './AccountGroupCard.tsx'
import { includesPlanned } from './accountsLoader.ts'
import { HomeFilters } from './HomeFilters.tsx'
import type { homeLoader } from './homeLoader.ts'

/**
 * The first screen: the open accounts grouped by bank (or by currency), each group with the
 * total the backend calculates. The full accounts list stays in the menu.
 */
export function HomePage() {
  const { groups, by, baseCurrency, currencies } = useLoaderData<typeof homeLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const base = currencies.find(({ code }) => code === baseCurrency)
  const title = t('home.title')

  return (
    <>
      <title>{pageTitle(title)}</title>
      <h1>{title}</h1>
      {/* A new URL resets the choices to its values. */}
      <HomeFilters key={searchParams.toString()} />
      {groups.length > 0 && base ? (
        <>
          <p className={page.hint}>
            {includesPlanned(searchParams) ? t('accounts.balance.withPlanned') : t('accounts.balance.now')}{' '}
            {t('home.approximateHint', { code: base.code })}
          </p>
          {groups.map((group) => (
            <AccountGroupCard
              key={group.bank ?? group.currency?.code ?? 'none'}
              group={group}
              by={by}
              base={base}
              currencies={currencies}
            />
          ))}
        </>
      ) : (
        <>
          <EmptyState text={t('accounts.empty.none')} />
          <Link to="/accounts/new" state={backState(location)} className={page.actionLink}>
            <Icon name="plus" />
            {t('accounts.new')}
          </Link>
        </>
      )}
    </>
  )
}
