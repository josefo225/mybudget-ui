import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import page from '../components/Page.module.css'
import type { Currency } from '../currencies/types.ts'
import { t } from '../i18n/t.ts'
import { BudgetCategoryFields } from './BudgetCategoryFields.tsx'
import type { BudgetLine } from './budgetForm.ts'
import type { CategoryChoice } from './choices.ts'
import { PERIOD_LABELS, PERIODS } from './period.ts'
import styles from './BudgetFields.module.css'

type BudgetFieldsProps = {
  choices: CategoryChoice[]
  base: Currency
  currencies: Currency[]
  amountDecimals: number
  errors: Partial<Record<string, ApiFieldError>>
  /** The starting values: the saved ones when editing. */
  initial: { name: string; period: string; lines: BudgetLine[] }
  onLinesChange?: () => void
}

/** A budget's name, period and category lines. */
export function BudgetFields({
  choices,
  base,
  currencies,
  amountDecimals,
  errors,
  initial,
  onLinesChange,
}: BudgetFieldsProps) {
  const ids = { name: useId(), nameError: useId(), period: useId(), periodError: useId() }
  return (
    <>
      <div className={`${page.field} ${styles.short}`}>
        <label htmlFor={ids.name}>{t('budget.name')}</label>
        <input
          id={ids.name}
          name="name"
          autoComplete="off"
          required
          maxLength={120}
          defaultValue={initial.name}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? ids.nameError : undefined}
        />
        <FieldError id={ids.nameError} error={errors.name} />
      </div>
      <div className={`${page.field} ${styles.short}`}>
        <label htmlFor={ids.period}>{t('budget.period')}</label>
        <select
          id={ids.period}
          name="period"
          defaultValue={initial.period}
          aria-invalid={errors.period ? true : undefined}
          aria-describedby={errors.period ? ids.periodError : undefined}
        >
          {PERIODS.map((period) => (
            <option key={period} value={period}>
              {t(PERIOD_LABELS[period])}
            </option>
          ))}
        </select>
        <FieldError id={ids.periodError} error={errors.period} />
      </div>
      <BudgetCategoryFields
        choices={choices}
        initial={initial.lines}
        base={base}
        currencies={currencies}
        amountDecimals={amountDecimals}
        errors={errors}
        onLinesChange={onLinesChange}
      />
    </>
  )
}
