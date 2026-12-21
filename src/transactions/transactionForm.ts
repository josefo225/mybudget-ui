import { plainDecimal } from '../money/decimalMask.ts'
import type { Transaction } from './types.ts'

/**
 * A transaction form's values as the API reads them (the fields create and edit share). Money
 * stays a string, as typed, without the thousands separators the inputs show. A field the form
 * doesn't show is left out: the exchange rate in the base currency (the backend uses 1). A blank
 * description is sent as the chosen category's own name (`categoryName`).
 */
export function transactionFields(form: FormData) {
  const text = (name: string) => String(form.get(name) ?? '')
  const categoryId = text('categoryId')
  return {
    date: text('date'),
    description: text('description').trim() === '' ? text('categoryName') : text('description'),
    type: text('type'),
    amount: plainDecimal(text('amount')),
    exchangeRate: plainDecimal(text('exchangeRate')) || undefined,
    categoryId: categoryId ? Number(categoryId) : null,
    bankDate: text('bankDate') || null,
    // Blank bank texts are saved as null by the backend.
    bankReference: text('bankReference'),
    bankDescription: text('bankDescription'),
  }
}

/** The fields as a text key, to tell whether the form differs from the saved transaction. */
export function fieldsKey(fields: ReturnType<typeof transactionFields>): string {
  return JSON.stringify([
    fields.date,
    fields.description,
    fields.type,
    fields.amount,
    fields.exchangeRate ?? null,
    fields.categoryId,
    fields.bankDate,
    fields.bankReference,
    fields.bankDescription,
  ])
}

/** The saved transaction's key, as `fieldsKey` gives it for an unchanged form. */
export function savedFieldsKey(transaction: Transaction, withRate: boolean): string {
  return fieldsKey({
    date: transaction.date,
    description: transaction.description,
    type: transaction.type,
    amount: transaction.amount,
    exchangeRate: withRate ? transaction.exchangeRate : undefined,
    categoryId: transaction.category?.id ?? null,
    bankDate: transaction.bankDate,
    bankReference: transaction.bankReference ?? '',
    bankDescription: transaction.bankDescription ?? '',
  })
}
