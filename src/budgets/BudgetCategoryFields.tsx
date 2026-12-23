import { useId, useState } from 'react'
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
import { newLine, type BudgetLine } from './budgetForm.ts'
import { overlaps, type CategoryChoice } from './choices.ts'
import { FLOW_LABELS, FLOWS } from './period.ts'
import styles from './BudgetCategoryFields.module.css'

type Row = BudgetLine & { key: string }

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
 * The budget's lines: a category (searched by typing), money in or out, a currency and the planned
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
  const [rows, setRows] = useState<Row[]>(() =>
    initial.map((line, index) => ({ ...line, key: `initial-${index}` })),
  )
  const byId = new Map(choices.map((choice) => [String(choice.id), choice]))

  // Synchronously, so the form's change check reads the lines as they are now.
  function changeRows(next: Row[]) {
    flushSync(() => setRows(next))
    onLinesChange?.()
  }

  function chosenElsewhere(row: Row): CategoryChoice[] {
    return rows.flatMap((other) => {
      const chosen = other.key === row.key ? undefined : byId.get(other.categoryId)
      return chosen ? [chosen] : []
    })
  }

  return (
    <fieldset className={styles.lines}>
      <legend>{t('budget.categories')}</legend>
      <p className={page.hint}>{t('budget.categories.hint', { code: base.code })}</p>
      <FieldError id={`${id}-categories`} error={errors.categories} />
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
          <div key={row.key} className={styles.line}>
            <CategorySearchField
              label={t('budget.category', { n })}
              options={choices
                .filter(
                  (choice) =>
                    String(choice.id) === row.categoryId || !taken.some((chosen) => overlaps(chosen, choice)),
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
              <label htmlFor={ids.type}>{t('budget.type', { n })}</label>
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
            <div className={page.field}>
              <label htmlFor={ids.currency}>{t('budget.currency', { n })}</label>
              <select
                id={ids.currency}
                name="currencyCode"
                value={code}
                onChange={(event) =>
                  // Also shows or hides the rate, before the form's change check reads it.
                  changeRows(
                    rows.map((item) =>
                      item.key === row.key ? { ...item, currencyCode: event.target.value } : item,
                    ),
                  )
                }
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
            <AmountFields
              errors={{
                amount: errors[`categories[${index}].amount`],
                exchangeRate: errors[`categories[${index}].exchangeRate`],
              }}
              currencyCode={code}
              rateTo={rateTo}
              baseDecimals={amountDecimals}
              initial={row}
              labels={{
                amount: t('budget.amount', { n, code }),
                rate: t('budget.rate', { n, from: code, to: base.code }),
                base: t('budget.baseAmount', { n, code: base.code }),
              }}
            />
            {/* Keeps one rate per line, in order: none in the base currency. */}
            {rateTo === null && <input type="hidden" name="exchangeRate" value="" />}
            <button
              type="button"
              className={page.linkButton}
              disabled={rows.length === 1}
              aria-label={t('budget.removeCategory', { n })}
              onClick={() => changeRows(rows.filter((item) => item.key !== row.key))}
            >
              <Icon name="trash" size={18} />
              {t('budget.remove')}
            </button>
          </div>
        )
      })}
      <div>
        <button
          type="button"
          onClick={() => changeRows([...rows, { key: crypto.randomUUID(), ...newLine(base) }])}
        >
          <Icon name="plus" />
          {t('budget.addCategory')}
        </button>
      </div>
    </fieldset>
  )
}
