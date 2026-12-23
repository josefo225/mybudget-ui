import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import type { PlacedCategory } from '../categories/tree.ts'
import { FieldError } from '../components/FieldError.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { DecimalInput } from '../money/DecimalInput.tsx'
import { CategoryField } from '../transactions/CategoryField.tsx'
import { FREQUENCIES, FREQUENCY_LABELS } from './frequency.ts'
import type { RecurringTransaction } from './types.ts'

/** The id of a field's error message, from the field's own id. */
function errorId(id: string): string {
  return `${id}-error`
}

type RecurringFieldsProps = {
  errors: Partial<Record<string, ApiFieldError>>
  /** The saved rule when editing; nothing for a new one. */
  initial?: RecurringTransaction
  /** The currency the amount is in (the account's), e.g. "USD". */
  currencyCode: string
  /** The open categories to offer. */
  categories: PlacedCategory[]
  /** A new rule's start date (today); an edited one starts on its saved date. */
  initialStart?: string
}

/** The fields a new and an edited rule share: what, how much, which category, when it repeats. */
export function RecurringFields({
  errors,
  initial,
  currencyCode,
  categories,
  initialStart,
}: RecurringFieldsProps) {
  // Editing: changing the start date restarts the rule, and the field says so.
  const editing = initial !== undefined
  const ids = {
    description: useId(),
    type: useId(),
    amount: useId(),
    frequency: useId(),
    startDate: useId(),
    startHint: useId(),
    endDate: useId(),
    endHint: useId(),
  }
  const described = (id: string, field: string, hint?: string) =>
    [hint, errors[field] ? errorId(id) : undefined].filter(Boolean).join(' ') || undefined
  const invalid = (field: string) => (errors[field] ? true : undefined)

  return (
    <>
      <div className={page.field}>
        <label htmlFor={ids.description}>{t('recurring.description')}</label>
        <input
          id={ids.description}
          name="description"
          autoComplete="off"
          required
          maxLength={255}
          defaultValue={initial?.description}
          aria-invalid={invalid('description')}
          aria-describedby={described(ids.description, 'description')}
        />
        <FieldError id={errorId(ids.description)} error={errors.description} />
      </div>
      <CategoryField categories={categories} current={initial?.category ?? null} error={errors.categoryId} />
      <div className={page.field}>
        <label htmlFor={ids.type}>{t('transaction.type')}</label>
        <select
          id={ids.type}
          name="type"
          required
          defaultValue={initial?.type ?? 'OUTFLOW'}
          aria-invalid={invalid('type')}
          aria-describedby={described(ids.type, 'type')}
        >
          <option value="OUTFLOW">{t('transaction.type.OUTFLOW')}</option>
          <option value="INFLOW">{t('transaction.type.INFLOW')}</option>
        </select>
        <FieldError id={errorId(ids.type)} error={errors.type} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.amount}>{t('transaction.amountIn', { code: currencyCode })}</label>
        <DecimalInput
          id={ids.amount}
          name="amount"
          required
          maxDecimals={4}
          defaultValue={initial?.amount}
          aria-invalid={invalid('amount')}
          aria-describedby={described(ids.amount, 'amount')}
        />
        <FieldError id={errorId(ids.amount)} error={errors.amount} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.frequency}>{t('recurring.frequency')}</label>
        <select
          id={ids.frequency}
          name="frequency"
          required
          defaultValue={initial?.frequency ?? 'MONTHLY'}
          aria-invalid={invalid('frequency')}
          aria-describedby={described(ids.frequency, 'frequency')}
        >
          {FREQUENCIES.map((frequency) => (
            <option key={frequency} value={frequency}>
              {t(FREQUENCY_LABELS[frequency])}
            </option>
          ))}
        </select>
        <FieldError id={errorId(ids.frequency)} error={errors.frequency} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.startDate}>{t('recurring.startDate')}</label>
        <input
          id={ids.startDate}
          name="startDate"
          type="date"
          required
          defaultValue={initial?.startDate ?? initialStart}
          aria-invalid={invalid('startDate')}
          aria-describedby={described(ids.startDate, 'startDate', ids.startHint)}
        />
        <p id={ids.startHint} className={page.hint}>
          {editing ? t('recurring.startDate.restartHint') : t('recurring.startDate.hint')}
        </p>
        <FieldError id={errorId(ids.startDate)} error={errors.startDate} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.endDate}>{t('recurring.endDate')}</label>
        <input
          id={ids.endDate}
          name="endDate"
          type="date"
          defaultValue={initial?.endDate ?? ''}
          aria-invalid={invalid('endDate')}
          aria-describedby={described(ids.endDate, 'endDate', ids.endHint)}
        />
        <p id={ids.endHint} className={page.hint}>
          {t('recurring.endDate.hint')}
        </p>
        <FieldError id={errorId(ids.endDate)} error={errors.endDate} />
      </div>
    </>
  )
}
