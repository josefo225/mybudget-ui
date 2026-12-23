import { useId } from 'react'
import page from '../components/Page.module.css'
import { currencyName } from '../currencies/currencyName.ts'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { DecimalInput } from '../money/DecimalInput.tsx'
import { plainDecimal } from '../money/decimalMask.ts'
import styles from './BudgetCategoryFields.module.css'

/** The most decimals the API takes in an exchange rate. */
const RATE_DECIMALS = 6

/** A currency other than the base one and the usual rate to it (plain, "" when none). */
export type RateDefault = { code: string; rate: string }

type BudgetRateDefaultProps = {
  value: RateDefault
  base: Currency
  /** The currencies other than the base one. */
  foreign: Currency[]
  /** The rate a currency starts with when it is chosen here (that of its first line, or ""). */
  rateOf: (code: string) => string
  onChange: (value: RateDefault) => void
  /** Sets the rate on every line in the currency. */
  onApply: () => void
}

/**
 * The usual exchange rate of one currency, above the lines: a line that changes to that currency
 * starts with it, and Apply sets it on all the lines in it. A help only: its fields have no name,
 * so only the lines' own rates are sent.
 */
export function BudgetRateDefault({
  value,
  base,
  foreign,
  rateOf,
  onChange,
  onApply,
}: BudgetRateDefaultProps) {
  const ids = { currency: useId(), rate: useId(), hint: useId() }
  return (
    <div className={styles.rateDefault}>
      <div className={page.field}>
        <label htmlFor={ids.currency}>{t('budget.rateDefault.currency')}</label>
        <select
          id={ids.currency}
          value={value.code}
          onChange={(event) => onChange({ code: event.target.value, rate: rateOf(event.target.value) })}
        >
          {foreign.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {t('currency.option', {
                name: currencyName(currency),
                code: currency.code,
                symbol: currency.symbol,
              })}
            </option>
          ))}
        </select>
      </div>
      <div className={page.field}>
        <label htmlFor={ids.rate}>{t('budget.rateDefault.rate', { from: value.code, to: base.code })}</label>
        {/* A new currency starts with its own rate. */}
        <DecimalInput
          key={value.code}
          id={ids.rate}
          maxDecimals={RATE_DECIMALS}
          defaultValue={value.rate}
          title={t('budget.rateDefault.hint', { code: value.code })}
          onChange={(event) => onChange({ code: value.code, rate: plainDecimal(event.currentTarget.value) })}
        />
      </div>
      <button type="button" disabled={value.rate === ''} onClick={onApply}>
        {t('budget.rateDefault.apply', { code: value.code })}
      </button>
    </div>
  )
}
