import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { pathLabel, type PlacedCategory } from '../categories/tree.ts'
import { FieldError } from '../components/FieldError.tsx'
import page from '../components/Page.module.css'
import { t } from '../i18n/t.ts'
import { AmountFields } from '../money/AmountFields.tsx'
import type { Transaction } from './types.ts'

/** The id of a field's error message, from the field's own id. */
function errorId(id: string): string {
  return `${id}-error`
}

type FieldValues = Pick<
  Transaction,
  'date' | 'description' | 'type' | 'amount' | 'exchangeRate' | 'baseAmount'
> & {
  category: Transaction['category']
  bankDate: string | null
  bankReference: string | null
  bankDescription: string | null
}

type TransactionFieldsProps = {
  /** The API's field errors, by field name. */
  errors: Partial<Record<string, ApiFieldError>>
  /** The starting values: the saved ones when editing, the defaults for a new one. */
  initial: Partial<FieldValues> & Pick<FieldValues, 'date'>
  /** The currency the amount is in (the account's), e.g. "USD". */
  currencyCode: string
  /** The base currency when it differs from the account's (the rate is asked); null otherwise. */
  rateTo: string | null
  /** The decimals of a calculated base amount: the user's `amountDecimals` setting. */
  baseDecimals: number
  /** The open categories to offer; null for an initial balance (it never has one). */
  categories: PlacedCategory[] | null
}

/** The fields a new and an edited transaction share: when, what, how much, category, bank details. */
export function TransactionFields({
  errors,
  initial,
  currencyCode,
  rateTo,
  baseDecimals,
  categories,
}: TransactionFieldsProps) {
  const ids = {
    date: useId(),
    description: useId(),
    type: useId(),
    category: useId(),
    bankDate: useId(),
    bankReference: useId(),
    bankDescription: useId(),
  }
  const described = (id: string, field: string, hint?: string) =>
    [hint, errors[field] ? errorId(id) : undefined].filter(Boolean).join(' ') || undefined
  const current = initial.category
  // A category closed after it was chosen: still shown, so saving keeps it.
  const keepsClosed = current && categories && !categories.some(({ node }) => node.id === current.id)
  const bankErrors = Boolean(errors.bankDate || errors.bankReference || errors.bankDescription)
  const hasBankValues = Boolean(initial.bankDate || initial.bankReference || initial.bankDescription)

  return (
    <>
      <div className={page.field}>
        <label htmlFor={ids.date}>{t('transaction.date')}</label>
        <input
          id={ids.date}
          name="date"
          type="date"
          required
          defaultValue={initial.date}
          aria-invalid={errors.date ? true : undefined}
          aria-describedby={described(ids.date, 'date')}
        />
        <FieldError id={errorId(ids.date)} error={errors.date} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.description}>{t('transaction.description')}</label>
        <input
          id={ids.description}
          name="description"
          autoComplete="off"
          required
          maxLength={255}
          defaultValue={initial.description}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={described(ids.description, 'description')}
        />
        <FieldError id={errorId(ids.description)} error={errors.description} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.type}>{t('transaction.type')}</label>
        <select
          id={ids.type}
          name="type"
          required
          defaultValue={initial.type ?? 'OUTFLOW'}
          aria-invalid={errors.type ? true : undefined}
          aria-describedby={described(ids.type, 'type')}
        >
          <option value="OUTFLOW">{t('transaction.type.OUTFLOW')}</option>
          <option value="INFLOW">{t('transaction.type.INFLOW')}</option>
        </select>
        <FieldError id={errorId(ids.type)} error={errors.type} />
      </div>
      <AmountFields
        errors={errors}
        currencyCode={currencyCode}
        rateTo={rateTo}
        baseDecimals={baseDecimals}
        initial={{
          amount: initial.amount,
          exchangeRate: initial.exchangeRate,
          baseAmount: initial.baseAmount,
        }}
      />
      {categories && (
        <div className={page.field}>
          <label htmlFor={ids.category}>{t('transaction.category')}</label>
          <select
            id={ids.category}
            name="categoryId"
            defaultValue={current ? String(current.id) : ''}
            aria-invalid={errors.categoryId ? true : undefined}
            aria-describedby={described(ids.category, 'categoryId')}
          >
            <option value="">{t('transaction.noCategory')}</option>
            {keepsClosed && (
              <option value={current.id}>{t('transactions.filter.closed', { name: current.name })}</option>
            )}
            {categories.map(({ node, path }) => (
              <option key={node.id} value={node.id}>
                {pathLabel(path)}
              </option>
            ))}
          </select>
          <FieldError id={errorId(ids.category)} error={errors.categoryId} />
        </div>
      )}
      {/* Folded unless it holds something: most transactions have no bank details. */}
      <details open={hasBankValues || bankErrors}>
        <summary>{t('transaction.bankDetails')}</summary>
        <div className={page.stackedForm}>
          <div className={page.field}>
            <label htmlFor={ids.bankDate}>{t('transaction.bankDate')}</label>
            <input
              id={ids.bankDate}
              name="bankDate"
              type="date"
              defaultValue={initial.bankDate ?? ''}
              aria-invalid={errors.bankDate ? true : undefined}
              aria-describedby={described(ids.bankDate, 'bankDate')}
            />
            <FieldError id={errorId(ids.bankDate)} error={errors.bankDate} />
          </div>
          <div className={page.field}>
            <label htmlFor={ids.bankReference}>{t('transaction.bankReference')}</label>
            <input
              id={ids.bankReference}
              name="bankReference"
              autoComplete="off"
              maxLength={120}
              defaultValue={initial.bankReference ?? ''}
              aria-invalid={errors.bankReference ? true : undefined}
              aria-describedby={described(ids.bankReference, 'bankReference')}
            />
            <FieldError id={errorId(ids.bankReference)} error={errors.bankReference} />
          </div>
          <div className={page.field}>
            <label htmlFor={ids.bankDescription}>{t('transaction.bankDescription')}</label>
            <input
              id={ids.bankDescription}
              name="bankDescription"
              autoComplete="off"
              maxLength={255}
              defaultValue={initial.bankDescription ?? ''}
              aria-invalid={errors.bankDescription ? true : undefined}
              aria-describedby={described(ids.bankDescription, 'bankDescription')}
            />
            <FieldError id={errorId(ids.bankDescription)} error={errors.bankDescription} />
          </div>
        </div>
      </details>
    </>
  )
}
