import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { ApiFieldError } from '../api/ApiError.ts'
import { CategorySearchField } from '../categories/CategorySearchField.tsx'
import { pathLabel } from '../categories/tree.ts'
import { FieldError } from '../components/FieldError.tsx'
import { Icon } from '../components/Icon.tsx'
import page from '../components/Page.module.css'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { currencyName } from '../currencies/currencyName.ts'
import { AmountFields } from '../money/AmountFields.tsx'
import { multiply } from '../money/decimal.ts'
import { plainDecimal } from '../money/decimalMask.ts'
import { BudgetRateDefault, type RateDefault } from './BudgetRateDefault.tsx'
import { newLine, type BudgetLine } from './budgetForm.ts'
import { overlaps, type CategoryChoice } from './choices.ts'
import { FLOW_LABELS, FLOWS } from './period.ts'
import styles from './BudgetCategoryFields.module.css'

/** A line as the form keeps it; a new `filled` shows its amount fields again with the line's values. */
type Row = BudgetLine & { key: string; filled: number }

type BudgetCategoryFieldsProps = {
  choices: CategoryChoice[]
  initial: BudgetLine[]
  /** The base currency: a line in another one asks for the exchange rate to it. */
  base: Currency
  currencies: Currency[]
  /** The decimals of the "amount in the base currency" help: the user's `amountDecimals`. */
  amountDecimals: number
  /** The API's field errors, by field name (`categories[1].amount`). */
  errors: Partial<Record<string, ApiFieldError>>
  /** Called after a line is added or removed or its currency changes, once the form shows it. */
  onLinesChange?: () => void
}

/**
 * The budget's lines, each a box: a category (searched by typing), money in or out, a currency and the planned
 * amount in it (with the exchange rate to the base currency for another one), added and removed freely. A category chosen in one line is not suggested in the others, nor are its
 * ancestors and descendants (it already covers them); the API checks it again.
 */
export function BudgetCategoryFields({
  choices,
  initial,
  base,
  currencies,
  amountDecimals,
  errors,
  onLinesChange,
}: BudgetCategoryFieldsProps) {
  const id = useId()
  const linesRef = useRef<HTMLFieldSetElement>(null)
  const [rows, setRows] = useState<Row[]>(() =>
    initial.map((line, index) => ({ ...line, key: `initial-${index}`, filled: 0 })),
  )
  const foreign = currencies.filter((currency) => currency.code !== base.code)
  // The rate of a currency's first line, to start the usual rate with.
  const rateOf = (code: string) =>
    rows.find((row) => row.currencyCode === code && row.exchangeRate)?.exchangeRate ?? ''
  const [rateDefault, setRateDefault] = useState<RateDefault>(() => {
    const code =
      initial.find((line) => line.currencyCode !== base.code)?.currencyCode ?? foreign[0]?.code ?? ''
    return { code, rate: initial.find((line) => line.currencyCode === code)?.exchangeRate ?? '' }
  })
  const byId = new Map(choices.map((choice) => [String(choice.id), choice]))

  // Synchronously, so the form's change check reads the lines as they are now.
  function changeRows(next: Row[]) {
    flushSync(() => setRows(next))
    onLinesChange?.()
  }

  /** What the line's amount says now (plain), read from the form. */
  function amountNow(index: number): string {
    const amount = linesRef.current?.querySelectorAll<HTMLInputElement>('input[name="amount"]')[index]
    return amount ? plainDecimal(amount.value) : ''
  }

  /** The line with a new rate, and its base amount calculated as the rate field does it. */
  function withRate(row: Row, index: number, rate: string): Row {
    const amount = amountNow(index)
    const baseAmount = multiply(amount, rate, amountDecimals) ?? ''
    return { ...row, amount, exchangeRate: rate, baseAmount, filled: row.filled + 1 }
  }

  function changeCurrency(row: Row, index: number, code: string) {
    // From the base currency (no rate yet) to the usual rate's: the line starts with that rate.
    const usual = row.currencyCode === base.code && code === rateDefault.code && rateDefault.rate !== ''
    const changed = { ...row, currencyCode: code }
    changeRows(
      rows.map((item) =>
        item.key === row.key ? (usual ? withRate(changed, index, rateDefault.rate) : changed) : item,
      ),
    )
  }

  function applyRate() {
    changeRows(
      rows.map((row, index) =>
        row.currencyCode === rateDefault.code ? withRate(row, index, rateDefault.rate) : row,
      ),
    )
  }

  function chosenElsewhere(row: Row): CategoryChoice[] {
    return rows.flatMap((other) => {
      const chosen = other.key === row.key ? undefined : byId.get(other.categoryId)
      return chosen ? [chosen] : []
    })
  }

  return (
    <fieldset className={styles.lines} ref={linesRef}>
      <legend>{t('budget.categories')}</legend>
      <p className={page.hint}>{t('budget.categories.hint', { code: base.code })}</p>
      <FieldError id={`${id}-categories`} error={errors.categories} />
      {foreign.length > 0 && (
        <BudgetRateDefault
          value={rateDefault}
          base={base}
          foreign={foreign}
          rateOf={rateOf}
          onChange={setRateDefault}
          onApply={applyRate}
        />
      )}
      {rows.map((row, index) => {
        const n = index + 1
        const ids = { type: `${id}-type-${row.key}`, currency: `${id}-currency-${row.key}` }
        const categoryError = errors[`categories[${index}].categoryId`]
        const typeError = errors[`categories[${index}].type`]
        const currencyError = errors[`categories[${index}].currencyCode`]
        const code = row.currencyCode
        const rateTo = code === base.code ? null : base.code
        const taken = chosenElsewhere(row)
        return (
          // The box tells the lines apart on screen; its name does it for screen readers.
          <fieldset key={row.key} className={styles.line} aria-label={t('budget.line', { n })}>
            <div className={styles.lineTop}>
              <CategorySearchField
                label={t('budget.category')}
                options={choices
                  .filter(
                    (choice) =>
                      String(choice.id) === row.categoryId ||
                      !taken.some((chosen) => overlaps(chosen, choice)),
                  )
                  .map((choice) => ({
                    id: choice.id,
                    name: choice.path.at(-1) ?? '',
                    label: choice.active
                      ? pathLabel(choice.path)
                      : t('category.closedOption', { path: pathLabel(choice.path) }),
                  }))}
                initialId={row.categoryId ? Number(row.categoryId) : null}
                required
                error={categoryError}
                onChoose={(chosenId) =>
                  setRows(
                    rows.map((item) =>
                      item.key === row.key
                        ? { ...item, categoryId: chosenId === null ? '' : String(chosenId) }
                        : item,
                    ),
                  )
                }
              />
              <div className={`${page.field} ${styles.type}`}>
                <label htmlFor={ids.type}>{t('budget.type')}</label>
                <select
                  id={ids.type}
                  name="type"
                  defaultValue={row.type}
                  aria-invalid={typeError ? true : undefined}
                  aria-describedby={typeError ? `${ids.type}-error` : undefined}
                >
                  {FLOWS.map((flow) => (
                    <option key={flow} value={flow}>
                      {t(FLOW_LABELS[flow])}
                    </option>
                  ))}
                </select>
                <FieldError id={`${ids.type}-error`} error={typeError} />
              </div>
              <button
                type="button"
                className={page.linkButton}
                disabled={rows.length === 1}
                onClick={() => changeRows(rows.filter((item) => item.key !== row.key))}
              >
                <Icon name="trash" size={18} />
                {t('budget.remove')}
              </button>
            </div>
            <div className={styles.lineMoney}>
              <div className={`${page.field} ${styles.currency}`}>
                <label htmlFor={ids.currency}>{t('budget.currency')}</label>
                <select
                  id={ids.currency}
                  name="currencyCode"
                  value={code}
                  // Also shows or hides the rate, before the form's change check reads it.
                  onChange={(event) => changeCurrency(row, index, event.target.value)}
                  aria-invalid={currencyError ? true : undefined}
                  aria-describedby={currencyError ? `${ids.currency}-error` : undefined}
                >
                  {currencies.map((currency) => (
                    <option key={currency.code} value={currency.code}>
                      {t('currency.option', {
                        name: currencyName(currency),
                        code: currency.code,
                        symbol: currency.symbol,
                      })}
                    </option>
                  ))}
                </select>
                <FieldError id={`${ids.currency}-error`} error={currencyError} />
              </div>
              <div className={styles.amounts}>
                <AmountFields
                  key={row.filled}
                  errors={{
                    amount: errors[`categories[${index}].amount`],
                    exchangeRate: errors[`categories[${index}].exchangeRate`],
                  }}
                  currencyCode={code}
                  rateTo={rateTo}
                  baseDecimals={amountDecimals}
                  hintsAsTooltips
                  initial={row}
                  labels={{
                    amount: t('budget.amount', { code }),
                    rate: t('budget.rate', { from: code, to: base.code }),
                    base: t('budget.baseAmount', { code: base.code }),
                  }}
                />
                {/* Keeps one rate per line, in order: none in the base currency. */}
                {rateTo === null && <input type="hidden" name="exchangeRate" value="" />}
              </div>
            </div>
          </fieldset>
        )
      })}
      <div>
        <button
          type="button"
          onClick={() => changeRows([...rows, { key: crypto.randomUUID(), filled: 0, ...newLine(base) }])}
        >
          <Icon name="plus" />
          {t('budget.addCategory')}
        </button>
      </div>
    </fieldset>
  )
}
