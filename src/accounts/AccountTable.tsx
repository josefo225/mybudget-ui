import { Link, useLocation } from 'react-router'
import { backState } from '../components/backTo.ts'
import { Badge } from '../components/Badge.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import styles from '../components/ListPage.module.css'
import { SortHeader } from '../components/SortHeader.tsx'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { Balance } from '../money/Balance.tsx'
import { sharesSymbol } from '../money/format.ts'
import { ACCOUNT_TYPE_LABELS } from './accountTypes.ts'
import type { Account } from './types.ts'

type AccountTableProps = {
  accounts: Account[]
  /** Every currency, to tell which symbols are ambiguous. */
  currencies: Currency[]
  /** The page's heading, which names the table for screen readers. */
  title: string
}

/** The API's default sort for accounts. */
const DEFAULT_SORT = 'name'

export function AccountTable({ accounts, currencies, title }: AccountTableProps) {
  const location = useLocation()
  return (
    <div className={styles.tableScroll}>
      <table aria-label={title}>
        <thead>
          <tr>
            <SortHeader property="name" label={t('accounts.column.name')} defaultProperty={DEFAULT_SORT} />
            <SortHeader
              property="accountType"
              label={t('accounts.column.type')}
              defaultProperty={DEFAULT_SORT}
            />
            <SortHeader property="bank" label={t('accounts.column.bank')} defaultProperty={DEFAULT_SORT} />
            <th scope="col">{t('accounts.column.currency')}</th>
            <th scope="col">{t('accounts.column.status')}</th>
            <th scope="col" className={styles.numeric}>
              {t('accounts.column.balance')}
            </th>
            <th scope="col">{t('accounts.column.transactions')}</th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <tr key={account.id}>
              <td>
                <Link to={`/accounts/${account.id}`} state={backState(location)}>
                  {account.name}
                </Link>
              </td>
              <td>{t(ACCOUNT_TYPE_LABELS[account.accountType])}</td>
              <td>{account.bank ?? '—'}</td>
              <td>{account.currency.code}</td>
              <td>
                {account.active ? (
                  <Badge tone="success">{t('accounts.open')}</Badge>
                ) : (
                  <Badge tone="neutral">{t('accounts.closed')}</Badge>
                )}
              </td>
              <td className={styles.numeric}>
                <Balance
                  balance={account.balance}
                  currency={account.currency}
                  accountType={account.accountType}
                  withCode={sharesSymbol(account.currency, currencies)}
                />
              </td>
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
  )
}
