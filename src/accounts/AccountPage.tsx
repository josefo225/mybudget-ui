import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { backState } from '../components/backTo.ts'
import { Badge } from '../components/Badge.tsx'
import { BackLink } from '../components/BackLink.tsx'
import { Icon } from '../components/Icon.tsx'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { currencyName } from '../currencies/currencyName.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { Balance } from '../money/Balance.tsx'
import { sharesSymbol } from '../money/format.ts'
import { AccountActiveForm } from './AccountActiveForm.tsx'
import { AccountEditForm } from './AccountEditForm.tsx'
import type { accountLoader } from './accountRoute.ts'
import { ACCOUNT_TYPE_LABELS } from './accountTypes.ts'
import { InitialBalanceSection } from './InitialBalanceSection.tsx'

/** One account: details, edit, initial balance and, last, close / reopen. */
export function AccountPage() {
  const { account, initialBalance, baseCurrency, amountDecimals, currencies, today } =
    useLoaderData<typeof accountLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const withCode = sharesSymbol(account.currency, currencies)

  return (
    <>
      <title>{pageTitle(account.name, t('accounts.title'))}</title>
      <BackLink to="/accounts" label={t('accounts.back')} />
      <div className={listStyles.titleRow}>
        <h1>
          {account.name}
          {!account.active && ' '}
          {!account.active && <span className={page.tag}>{t('account.closedTag')}</span>}
        </h1>
        <Link
          to={`/accounts/${account.id}/transactions`}
          state={backState(location)}
          className={page.linkButton}
        >
          <Icon name="transactions" size={20} />
          {t('account.seeTransactions')}
        </Link>
        {account.active && (
          <Link to={`/accounts/${account.id}/import`} className={page.linkButton}>
            <Icon name="upload" size={20} />
            {t('import.link')}
          </Link>
        )}
      </div>
      {/* After creating the account (see newAccountAction). */}
      {searchParams.has('created') && (
        <output className={page.saved}>{t('account.createdMessage', { name: account.name })}</output>
      )}
      <dl className={page.details}>
        <dt>{t('account.type')}</dt>
        <dd>{t(ACCOUNT_TYPE_LABELS[account.accountType])}</dd>
        <dt>{t('account.bank')}</dt>
        <dd>{account.bank ?? '—'}</dd>
        <dt>{t('account.currency')}</dt>
        <dd>
          {t('currency.option', {
            name: currencyName(account.currency),
            code: account.currency.code,
            symbol: account.currency.symbol,
          })}
        </dd>
        <dt>{t('account.status')}</dt>
        <dd>
          {account.active ? (
            <Badge tone="success">{t('accounts.open')}</Badge>
          ) : (
            <Badge tone="neutral">{t('accounts.closed')}</Badge>
          )}
        </dd>
        <dt>{t('account.balanceNow')}</dt>
        <dd>
          <Balance
            balance={account.balance}
            currency={account.currency}
            accountType={account.accountType}
            withCode={withCode}
          />
        </dd>
      </dl>

      <AccountEditForm account={account} />

      <InitialBalanceSection
        account={account}
        initialBalance={initialBalance}
        baseCurrency={baseCurrency}
        baseDecimals={amountDecimals}
        today={today}
        withCode={withCode}
      />

      {/* Last: closing makes the account's transactions read-only. */}
      <AccountActiveForm account={account} />
    </>
  )
}
