import { Link, useLocation } from 'react-router'
import { backState } from '../components/backTo.ts'
import { Icon } from '../components/Icon.tsx'
import listStyles from '../components/ListPage.module.css'
import page from '../components/Page.module.css'
import { currencyName } from '../currencies/currencyName.ts'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { Balance } from '../money/Balance.tsx'
import { formatAmount, formatRate, sharesSymbol } from '../money/format.ts'
import { ACCOUNT_TYPE_LABELS } from './accountTypes.ts'
import styles from './HomePage.module.css'
import type { AccountGroup, GroupBy } from './types.ts'

type AccountGroupCardProps = {
  group: AccountGroup
  by: GroupBy
  /** The user's base currency: the approximate totals and balances are in it. */
  base: Currency
  /** Every currency, to tell which symbols are ambiguous. */
  currencies: Currency[]
}

/**
 * One group of the home page: its name, its total as the backend calculated it (approximate in
 * the base currency, with the rates used, and marked when a currency has no rate yet), and its
 * accounts. Display only: every amount here comes from the backend.
 */
export function AccountGroupCard({ group, by, base, currencies }: AccountGroupCardProps) {
  const location = useLocation()
  const name = group.currency
    ? t('home.currencyGroup', { code: group.currency.code, name: currencyName(group.currency) })
    : (group.bank ?? t('home.noBank'))
  const withCode = (currency: Currency) => sharesSymbol(currency, currencies)
  // The currencies the backend had no rate for (their accounts have no base balance).
  const unrated = [
    ...new Set(
      group.accounts.filter(({ baseBalance }) => baseBalance === null).map(({ currency }) => currency.code),
    ),
  ].join(', ')
  const rates = group.rates
    .map(({ currencyCode, rate }) => t('home.rate', { code: currencyCode, rate: formatRate(rate) }))
    .join(', ')
  // In the base currency's own group the total is already in it: nothing to convert.
  const showsBase = group.currency?.code !== base.code
  const byBank = by === 'BANK'

  return (
    <section aria-label={name} className={page.card}>
      <div className={styles.groupHeading}>
        <h2>{name}</h2>
        <p className={styles.totals}>
          {group.total !== null && group.currency && (
            <span className={styles.total}>
              {formatAmount(group.total, group.currency, { withCode: withCode(group.currency) })}
            </span>
          )}
          {showsBase && group.baseTotal !== null && (
            <span className={group.total === null ? styles.total : styles.baseTotal}>
              {t('home.approximately', { amount: formatAmount(group.baseTotal, base) })}
            </span>
          )}
          {showsBase && rates && <span className={styles.note}>{rates}</span>}
          {showsBase && group.baseTotalIncomplete && (
            <span className={styles.note}>
              {group.baseTotal === null
                ? t('home.noTotal', { codes: unrated })
                : t('home.incomplete', { codes: unrated })}
            </span>
          )}
        </p>
      </div>
      <div className={listStyles.tableScroll}>
        <table aria-label={name}>
          <thead>
            <tr>
              <th scope="col">{t('accounts.column.name')}</th>
              <th scope="col">{t('accounts.column.type')}</th>
              <th scope="col">{byBank ? t('accounts.column.currency') : t('accounts.column.bank')}</th>
              <th scope="col" className={listStyles.numeric}>
                {t('accounts.column.balance')}
              </th>
              {byBank && (
                <th scope="col" className={listStyles.numeric}>
                  {t('home.column.base', { code: base.code })}
                </th>
              )}
              <th scope="col">{t('accounts.column.transactions')}</th>
            </tr>
          </thead>
          <tbody>
            {group.accounts.map((account) => (
              <tr key={account.id}>
                <td>
                  <Link to={`/accounts/${account.id}`} state={backState(location)}>
                    {account.name}
                  </Link>
                </td>
                <td>{t(ACCOUNT_TYPE_LABELS[account.accountType])}</td>
                <td>{byBank ? account.currency.code : (account.bank ?? '—')}</td>
                <td className={listStyles.numeric}>
                  <Balance
                    balance={account.balance}
                    currency={account.currency}
                    accountType={account.accountType}
                    withCode={withCode(account.currency)}
                  />
                </td>
                {byBank && (
                  <td className={listStyles.numeric}>
                    {/* Already in the base currency: the balance says it all. */}
                    {account.currency.code === base.code
                      ? ''
                      : account.baseBalance === null
                        ? t('home.noRate')
                        : t('home.approximately', { amount: formatAmount(account.baseBalance, base) })}
                  </td>
                )}
                <td>
                  <Link
                    to={`/accounts/${account.id}/transactions`}
                    state={backState(location)}
                    className={page.linkButton}
                    aria-label={t('accounts.seeTransactionsOf', { name: account.name })}
                  >
                    <Icon name="transactions" size={18} />
                    {t('accounts.seeTransactions')}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
