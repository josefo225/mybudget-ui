import { useId, useState } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { divide } from '../money/decimal.ts'
import { formatRate } from '../money/format.ts'

/** A plain decimal with a point, as the API reads amounts ("1500.50"). */
const DECIMAL = '[0-9]+([.][0-9]+)?'

/** The decimals of the rate shown while typing (the API's rates have 6). */
const RATE_DECIMALS = 6

type AmountInputProps = {
  name: string
  label: string
  value: string
  onChange: (value: string) => void
  error: ApiFieldError | undefined
}

/** One amount, typed as text and sent as typed. */
function AmountInput({ name, label, value, onChange, error }: AmountInputProps) {
  const ids = { input: useId(), hint: useId(), error: useId() }
  return (
    <div className={page.field}>
      <label htmlFor={ids.input}>{label}</label>
      <input
        id={ids.input}
        name={name}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        required
        pattern={DECIMAL}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${ids.hint} ${ids.error}` : ids.hint}
      />
      <p id={ids.hint} className={page.hint}>
        {t('money.decimalHint')}
      </p>
      <FieldError id={ids.error} error={error} />
    </div>
  )
}

type TransferAmountFieldsProps = {
  /** The API's field errors, by field name (`fromAmount`, `toAmount`). */
  errors: Partial<Record<string, ApiFieldError>>
  fromCode: string
  toCode: string
  initial?: { fromAmount?: string; toAmount?: string }
}

/**
 * A transfer's amounts: one field when both accounts have the same currency (sent as both),
 * otherwise the amount sent and the amount received, with the exchange rate between them shown
 * while typing, both ways. That rate is only a help to check the amounts: it is never sent, and
 * the backend calculates the real one (CLAUDE.md, Main principles: the approved exception).
 */
export function TransferAmountFields({ errors, fromCode, toCode, initial = {} }: TransferAmountFieldsProps) {
  const [fromAmount, setFromAmount] = useState(initial.fromAmount ?? '')
  const [toAmount, setToAmount] = useState(initial.toAmount ?? '')

  if (fromCode === toCode) {
    return (
      <AmountInput
        name="amount"
        label={t('transaction.amountIn', { code: fromCode })}
        value={fromAmount}
        onChange={setFromAmount}
        error={errors.fromAmount ?? errors.toAmount}
      />
    )
  }
  const rate = divide(toAmount, fromAmount, RATE_DECIMALS)
  const inverse = divide(fromAmount, toAmount, RATE_DECIMALS)
  return (
    <>
      <AmountInput
        name="fromAmount"
        label={t('transfer.amountSent', { code: fromCode })}
        value={fromAmount}
        onChange={setFromAmount}
        error={errors.fromAmount}
      />
      <AmountInput
        name="toAmount"
        label={t('transfer.amountReceived', { code: toCode })}
        value={toAmount}
        onChange={setToAmount}
        error={errors.toAmount}
      />
      {rate && inverse && (
        <output className={page.hint}>
          {t('transfer.typedRate', {
            rate: t('transfer.rateValue', { from: fromCode, rate: formatRate(rate), to: toCode }),
            inverse: t('transfer.rateValue', { from: toCode, rate: formatRate(inverse), to: fromCode }),
          })}
        </output>
      )}
    </>
  )
}
