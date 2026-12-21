import { useId, useState } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import type { accountAction } from './accountRoute.ts'
import type { Account } from './types.ts'

/** A plain decimal with a point, as the API reads amounts and rates ("1500.50"). */
const DECIMAL = '[0-9]+([.][0-9]+)?'

type InitialBalanceFormProps = {
  /** Shared with the section, which shows the confirmation once this form is gone. */
  fetcherKey: string
  account: Account
  baseCurrency: string | null
  /** The date field's default, `YYYY-MM-DD`. */
  today: string
}

/**
 * Sets the account's initial balance: an `INITIAL` transaction, once per account. Money in the
 * account is an inflow; a debt (a credit card's, by default) is an outflow. The exchange rate is
 * asked only when the account isn't in the base currency.
 */
export function InitialBalanceForm({ fetcherKey, account, baseCurrency, today }: InitialBalanceFormProps) {
  const fetcher = useFetcher<typeof accountAction>({ key: fetcherKey })
  // One key for this user action, made when the form appears and sent on every retry of it, so
  // a repeated submit never creates two initial balances (CLAUDE.md, API calls: idempotency).
  const [idempotencyKey] = useState(() => crypto.randomUUID())
  const result = fetcher.data
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const needsRate = account.currency.code !== baseCurrency
  const ids = {
    date: useId(),
    dateError: useId(),
    description: useId(),
    descriptionError: useId(),
    type: useId(),
    typeError: useId(),
    amount: useId(),
    amountHint: useId(),
    amountError: useId(),
    rate: useId(),
    rateHint: useId(),
    rateError: useId(),
  }

  return (
    <>
      <p className={page.hint}>{t('initialBalance.hint')}</p>
      <fetcher.Form method="post" className={page.stackedForm}>
        <input type="hidden" name="intent" value="initialBalance" />
        <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
        <div className={page.field}>
          <label htmlFor={ids.date}>{t('initialBalance.date')}</label>
          <input
            id={ids.date}
            name="date"
            type="date"
            required
            defaultValue={today}
            aria-invalid={errors.date ? true : undefined}
            aria-describedby={errors.date ? ids.dateError : undefined}
          />
          <FieldError id={ids.dateError} error={errors.date} />
        </div>
        <div className={page.field}>
          <label htmlFor={ids.description}>{t('initialBalance.description')}</label>
          <input
            id={ids.description}
            name="description"
            autoComplete="off"
            required
            maxLength={255}
            defaultValue={t('initialBalance.defaultDescription')}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? ids.descriptionError : undefined}
          />
          <FieldError id={ids.descriptionError} error={errors.description} />
        </div>
        <div className={page.field}>
          <label htmlFor={ids.type}>{t('initialBalance.kind')}</label>
          <select
            id={ids.type}
            name="type"
            required
            defaultValue={account.accountType === 'CREDIT_CARD' ? 'OUTFLOW' : 'INFLOW'}
            aria-invalid={errors.type ? true : undefined}
            aria-describedby={errors.type ? ids.typeError : undefined}
          >
            <option value="INFLOW">{t('initialBalance.kind.INFLOW')}</option>
            <option value="OUTFLOW">{t('initialBalance.kind.OUTFLOW')}</option>
          </select>
          <FieldError id={ids.typeError} error={errors.type} />
        </div>
        <div className={page.field}>
          <label htmlFor={ids.amount}>{t('initialBalance.amountIn', { code: account.currency.code })}</label>
          <input
            id={ids.amount}
            name="amount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            required
            pattern={DECIMAL}
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? `${ids.amountHint} ${ids.amountError}` : ids.amountHint}
          />
          <p id={ids.amountHint} className={page.hint}>
            {t('money.decimalHint')}
          </p>
          <FieldError id={ids.amountError} error={errors.amount} />
        </div>
        {needsRate && (
          <div className={page.field}>
            <label htmlFor={ids.rate}>
              {t('initialBalance.rate', { from: account.currency.code, to: baseCurrency ?? '' })}
            </label>
            <input
              id={ids.rate}
              name="exchangeRate"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              required
              pattern={DECIMAL}
              aria-invalid={errors.exchangeRate ? true : undefined}
              aria-describedby={errors.exchangeRate ? `${ids.rateHint} ${ids.rateError}` : ids.rateHint}
            />
            <p id={ids.rateHint} className={page.hint}>
              {t('initialBalance.rateHint', { from: account.currency.code, to: baseCurrency ?? '' })}
            </p>
            <FieldError id={ids.rateError} error={errors.exchangeRate} />
          </div>
        )}
        <div>
          <button type="submit" disabled={fetcher.state !== 'idle'}>
            <Icon name="save" />
            {t('initialBalance.submit')}
          </button>
        </div>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </>
  )
}
