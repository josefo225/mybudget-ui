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
import { DecimalInput } from '../money/DecimalInput.tsx'
import type { Flow } from '../money/types.ts'
import { overlaps, type CategoryChoice } from './choices.ts'
import { FLOW_LABELS, FLOWS } from './period.ts'
import styles from './BudgetCategoryFields.module.css'

/** A category line as the form starts it: the saved category id, type and amount ("" for a new line). */
export type BudgetLine = { categoryId: string; type: Flow; amount: string }

type Row = BudgetLine & { key: string }

type BudgetCategoryFieldsProps = {
  choices: CategoryChoice[]
  initial: BudgetLine[]
  /** The base currency, which the amounts are in. */
  base: Currency
  /** The API's field errors, by field name (`categories[1].amount`). */
  errors: Partial<Record<string, ApiFieldError>>
  /** Called after a line is added or removed, once the form shows it. */
  onLinesChange?: () => void
}

/**
 * The budget's lines: a category (searched by typing), money in or out and its planned amount
 * each, added and removed freely. A category chosen in one line is not suggested in the others, nor are its
 * ancestors and descendants (it already covers them); the API checks it again.
 */
export function BudgetCategoryFields({
  choices,
  initial,
  base,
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
        const ids = { type: `${id}-type-${row.key}`, amount: `${id}-amount-${row.key}` }
        const categoryError = errors[`categories[${index}].categoryId`]
        const typeError = errors[`categories[${index}].type`]
        const amountError = errors[`categories[${index}].amount`]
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
              <label htmlFor={ids.amount}>{t('budget.amount', { n, code: base.code })}</label>
              <DecimalInput
                id={ids.amount}
                name="amount"
                required
                maxDecimals={4}
                defaultValue={row.amount}
                aria-invalid={amountError ? true : undefined}
                aria-describedby={amountError ? `${ids.amount}-error` : undefined}
              />
              <FieldError id={`${ids.amount}-error`} error={amountError} />
            </div>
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
          onClick={() =>
            changeRows([...rows, { key: crypto.randomUUID(), categoryId: '', type: 'OUTFLOW', amount: '' }])
          }
        >
          <Icon name="plus" />
          {t('budget.addCategory')}
        </button>
      </div>
    </fieldset>
  )
}
