import { useId, useRef } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { divide, multiply } from './decimal.ts'
import { DecimalInput } from './DecimalInput.tsx'
import { groupDecimal, plainDecimal } from './decimalMask.ts'

/** The most decimals the API takes in an amount. */
const AMOUNT_DECIMALS = 4

/** The most decimals the API takes in an exchange rate. */
const RATE_DECIMALS = 6

/** A calculated value as the masked inputs show it (grouped), or empty when there is none. */
function shown(value: string | null): string {
  return value === null ? '' : groupDecimal(value)
}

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
  /**
   * An amount that may be left empty (saving a recurring transaction uses the rule's), with the
   * hint that says so. Required with the decimal hint by default.
   */
  optionalAmountHint?: string
  /** Other labels for the three fields (e.g. numbered, when a form has several lines of them). */
  labels?: { amount: string; rate: string; base: string }
  /**
   * The hints as the fields' tooltips (their `title`, which screen readers also read) instead of text
   * under them: for forms with many lines of these fields.
   */
  hintsAsTooltips?: boolean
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
  optionalAmountHint,
  hintsAsTooltips = false,
  labels = {
    amount: t('transaction.amountIn', { code: currencyCode }),
    rate: t('transaction.rate', { from: currencyCode, to: rateTo ?? '' }),
    base: t('transaction.baseAmountIn', { code: rateTo ?? '' }),
  },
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
      base.value = shown(multiply(plainDecimal(amount.value), plainDecimal(rate.value), baseDecimals))
    }
  }

  function fillRate() {
    const [amount, rate, base] = [refs.amount.current, refs.rate.current, refs.base.current]
    if (amount && rate && base) {
      rate.value = shown(divide(plainDecimal(base.value), plainDecimal(amount.value), RATE_DECIMALS))
    }
  }

  const hints = {
    amount: optionalAmountHint ?? t('money.decimalHint'),
    base: rateTo ? t('transaction.baseAmountHint', { from: currencyCode, to: rateTo }) : '',
  }
  const errorOnly = (id: string, field: string) => (errors[field] ? errorId(id) : undefined)

  return (
    <>
      <div className={page.field}>
        <label htmlFor={ids.amount}>{labels.amount}</label>
        <DecimalInput
          ref={refs.amount}
          id={ids.amount}
          name="amount"
          maxDecimals={AMOUNT_DECIMALS}
          required={optionalAmountHint === undefined}
          defaultValue={initial.amount}
          onChange={fillBase}
          aria-invalid={errors.amount ? true : undefined}
          title={hintsAsTooltips ? hints.amount : undefined}
          aria-describedby={
            hintsAsTooltips
              ? errorOnly(ids.amount, 'amount')
              : described(ids.amount, 'amount', ids.amountHint)
          }
        />
        {!hintsAsTooltips && (
          <p id={ids.amountHint} className={page.hint}>
            {hints.amount}
          </p>
        )}
        <FieldError id={errorId(ids.amount)} error={errors.amount} />
      </div>
      {rateTo && (
        <div className={page.fieldPair}>
          <div className={page.field}>
            <label htmlFor={ids.rate}>{labels.rate}</label>
            <DecimalInput
              ref={refs.rate}
              id={ids.rate}
              name="exchangeRate"
              maxDecimals={RATE_DECIMALS}
              required
              defaultValue={initial.exchangeRate}
              onChange={fillBase}
              title={hintsAsTooltips ? hints.base : undefined}
              aria-invalid={errors.exchangeRate ? true : undefined}
              aria-describedby={errorOnly(ids.rate, 'exchangeRate')}
            />
            <FieldError id={errorId(ids.rate)} error={errors.exchangeRate} />
          </div>
          <div className={page.field}>
            <label htmlFor={ids.base}>{labels.base}</label>
            {/* No name: a help to find or check the rate, never sent. */}
            <DecimalInput
              ref={refs.base}
              id={ids.base}
              maxDecimals={AMOUNT_DECIMALS}
              defaultValue={initial.baseAmount}
              onChange={fillRate}
              title={hintsAsTooltips ? hints.base : undefined}
              aria-describedby={hintsAsTooltips ? undefined : ids.baseHint}
            />
          </div>
          {!hintsAsTooltips && (
            <p id={ids.baseHint} className={page.hint}>
              {hints.base}
            </p>
          )}
        </div>
      )}
    </>
  )
}
