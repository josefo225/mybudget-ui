import { plainDecimal } from '../money/decimalMask.ts'
import type { ImportRow, ImportRowAsRead } from './types.ts'

/** A confirmed row as the API reads it: the transaction it is, or null to create it. */
type ImportRowToSave = ImportRowAsRead & { transactionId: number | null }

/** A preview row's fields as the save form keeps them (a hidden field each, as JSON). */
export function asRead(row: ImportRow): ImportRowAsRead {
  return {
    date: row.date,
    description: row.description,
    type: row.type,
    amount: row.amount,
    exchangeRate: row.exchangeRate,
    categoryId: row.category?.id ?? null,
    bankReference: row.bankReference,
    bankDescription: row.bankDescription,
  }
}

/**
 * The save form's rows as the API reads them: only the included ones, each with the transaction
 * it is (null: create it). A row to create takes the description and category the user gave; a
 * matched one keeps its own, so they are sent as read. The file's rate is for the rows without one.
 */
export function importBody(form: FormData) {
  const text = (name: string) => String(form.get(name) ?? '')
  const included = new Set(form.getAll('include').map(String))
  const read: ImportRowAsRead[] = form.getAll('row').map((row) => JSON.parse(String(row)))
  return {
    exchangeRate: plainDecimal(text('exchangeRate')) || undefined,
    rows: read.flatMap((row, index): ImportRowToSave[] => {
      if (!included.has(String(index))) {
        return []
      }
      const transactionId = text(`transactionId-${index}`)
      if (transactionId) {
        return [{ ...row, transactionId: Number(transactionId) }]
      }
      const categoryId = text(`categoryId-${index}`)
      return [
        {
          ...row,
          description: text(`description-${index}`) || row.description,
          categoryId: categoryId ? Number(categoryId) : null,
          transactionId: null,
        },
      ]
    }),
  }
}
