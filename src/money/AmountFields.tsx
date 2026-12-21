import { useId, useRef } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { divide, multiply } from './decimal.ts'

/** A plain decimal with a point, as the API reads amounts and rates ("1500.50"). */
const DECIMAL = '[0-9]+([.][0-9]+)?'

/** The most decimals the API takes in an exchange rate. */
const RATE_DECIMALS = 6

type AmountFieldsProps = {
  /** The API's field errors, by field name (`amount`, `exchangeRate`). */
  errors: Partial<Record<string, ApiFieldError>>
  /** The account's currency code, e.g. "USD". */
  currencyCode: string
  /** The base currency when it differs from the account's (the rate is asked); null otherwise. */
  rateTo: string | null
  /** The decimals of a calculated base amount: the user's `amountDecimals` setting. */
  baseDecimals: number
  initial?: { amount?: string; exchangeRate?: string; baseAmount?: string }
}

/** The id of a field's error message, from the field's own id. */
function errorId(id: string): string {
  return `${id}-error`
}

/**
 * The amount and, in another currency than the base one, the exchange rate with the amount in
 * the base currency next to it. The rate and the base amount fill each other in while typing:
 * typing one calculates the other (exactly, on the strings), and a new amount recalculates the
 * base amount. Only a help: the base amount is never sent (it has no name); the backend
 * calculates the real one from the rate. The approved exception to "the frontend doesn't
 * calculate" (CLAUDE.md, Main principles).
 */
export function AmountFields({
  errors,
  currencyCode,
  rateTo,
  baseDecimals,
  initial = {},
}: AmountFieldsProps) {
  const ids = { amount: useId(), amountHint: useId(), rate: useId(), base: useId(), baseHint: useId() }
  const refs = {
    amount: useRef<HTMLInputElement>(null),
    rate: useRef<HTMLInputElement>(null),
    base: useRef<HTMLInputElement>(null),
  }
  const described = (id: string, field: string, hint: string) =>
    errors[field] ? `${hint} ${errorId(id)}` : hint

  // The other field is set in the same event, before the form's own change handler reads it.
  function fillBase() {
    const [amount, rate, base] = [refs.amount.current, refs.rate.current, refs.base.current]
    if (amount && rate && base) {
      base.value = multiply(amount.value, rate.value, baseDecimals) ?? ''
    }
  }

  function fillRate() {
    const [amount, rate, base] = [refs.amount.current, refs.rate.current, refs.base.current]
    if (amount && rate && base) {
      rate.value = divide(base.value, amount.value, RATE_DECIMALS) ?? ''
    }
  }

  return (
    <>
      <div className={page.field}>
        <label htmlFor={ids.amount}>{t('transaction.amountIn', { code: currencyCode })}</label>
        <input
          ref={refs.amount}
          id={ids.amount}
          name="amount"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          required
          pattern={DECIMAL}
          defaultValue={initial.amount}
          onChange={fillBase}
          aria-invalid={errors.amount ? true : undefined}
          aria-describedby={described(ids.amount, 'amount', ids.amountHint)}
        />
        <p id={ids.amountHint} className={page.hint}>
          {t('money.decimalHint')}
        </p>
        <FieldError id={errorId(ids.amount)} error={errors.amount} />
      </div>
      {rateTo && (
        <div className={page.fieldPair}>
          <div className={page.field}>
            <label htmlFor={ids.rate}>{t('transaction.rate', { from: currencyCode, to: rateTo })}</label>
            <input
              ref={refs.rate}
              id={ids.rate}
              name="exchangeRate"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              required
              pattern={DECIMAL}
              defaultValue={initial.exchangeRate}
              onChange={fillBase}
              aria-invalid={errors.exchangeRate ? true : undefined}
              aria-describedby={errors.exchangeRate ? errorId(ids.rate) : undefined}
            />
            <FieldError id={errorId(ids.rate)} error={errors.exchangeRate} />
          </div>
          <div className={page.field}>
            <label htmlFor={ids.base}>{t('transaction.baseAmountIn', { code: rateTo })}</label>
            {/* No name: a help to find or check the rate, never sent. */}
            <input
              ref={refs.base}
              id={ids.base}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              pattern={DECIMAL}
              defaultValue={initial.baseAmount}
              onChange={fillRate}
              aria-describedby={ids.baseHint}
            />
          </div>
          <p id={ids.baseHint} className={page.hint}>
            {t('transaction.baseAmountHint', { from: currencyCode, to: rateTo })}
          </p>
        </div>
      )}
    </>
  )
}
