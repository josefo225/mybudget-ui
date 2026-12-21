import { Link, useFetcher, useLocation } from 'react-router'
import { backState } from '../components/backTo.ts'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { Amount } from '../money/Amount.tsx'
import { formatDate } from '../money/format.ts'
import type { Transaction } from '../transactions/types.ts'
import type { accountAction } from './accountRoute.ts'
import { InitialBalanceForm } from './InitialBalanceForm.tsx'
import type { Account } from './types.ts'

type InitialBalanceSectionProps = {
  account: Account
  /** The account's `INITIAL` transaction, or null if it has none yet. */
  initialBalance: Transaction | null
  /** The user's base currency code. */
  baseCurrency: string | null
  /** The decimals of a calculated base amount: the user's `amountDecimals` setting. */
  baseDecimals: number
  /** The date field's default, `YYYY-MM-DD`. */
  today: string
  /** Whether amounts need the currency code (a shared symbol). */
  withCode: boolean
}

/** The account's initial balance: shown once set; until then, a form to set it (open accounts only). */
export function InitialBalanceSection({
  account,
  initialBalance,
  baseCurrency,
  baseDecimals,
  today,
  withCode,
}: InitialBalanceSectionProps) {
  // The form's result, read here too: the confirmation stays once the form is gone.
  const fetcherKey = `initial-balance-${account.id}`
  const fetcher = useFetcher<typeof accountAction>({ key: fetcherKey })
  const location = useLocation()

  return (
    <section aria-labelledby="account-initial" className={page.card}>
      <h2 id="account-initial">
        <Icon name="wallet" />
        {t('initialBalance.title')}
      </h2>
      {initialBalance ? (
        <>
          <dl className={page.details}>
            <dt>{t('initialBalance.date')}</dt>
            <dd>{formatDate(initialBalance.date)}</dd>
            <dt>{t('initialBalance.description')}</dt>
            <dd>{initialBalance.description}</dd>
            <dt>{t('initialBalance.amount')}</dt>
            <dd>
              <Amount
                amount={initialBalance.amount}
                currency={account.currency}
                flow={initialBalance.type}
                withCode={withCode}
              />
            </dd>
          </dl>
          <p>
            <Link
              to={`/transactions/${initialBalance.id}`}
              state={backState(location)}
              className={page.linkButton}
            >
              <Icon name="edit" size={20} />
              {t('initialBalance.edit')}
            </Link>
          </p>
          {fetcher.data?.status === 'saved' && (
            <output className={page.saved}>{t('initialBalance.saved')}</output>
          )}
        </>
      ) : account.active ? (
        <InitialBalanceForm
          fetcherKey={fetcherKey}
          account={account}
          baseCurrency={baseCurrency}
          baseDecimals={baseDecimals}
          today={today}
        />
      ) : (
        <p className={page.hint}>{t('initialBalance.closed')}</p>
      )}
    </section>
  )
}
