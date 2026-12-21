import { plainDecimal } from '../money/decimalMask.ts'
import type { Transfer } from './types.ts'

/**
 * A transfer form's amounts as the API reads them. With both accounts in one currency the form
 * has one `amount`, sent as both; otherwise `fromAmount` and `toAmount`. Money stays a string,
 * as typed, without the thousands separators the inputs show.
 */
export function transferAmounts(form: FormData) {
  const text = (name: string) => plainDecimal(String(form.get(name) ?? ''))
  const single = form.has('amount')
  return {
    fromAmount: single ? text('amount') : text('fromAmount'),
    toAmount: single ? text('amount') : text('toAmount'),
  }
}

/** An edited transfer's values as `PUT /transfers/{id}` reads them: date, description, amounts. */
export function transferEdits(form: FormData) {
  const text = (name: string) => String(form.get(name) ?? '')
  return { date: text('date'), description: text('description'), ...transferAmounts(form) }
}

/** The values as a text key, to tell whether the form differs from the saved transfer. */
export function editKey(values: ReturnType<typeof transferEdits>): string {
  return JSON.stringify([values.date, values.description, values.fromAmount, values.toAmount])
}

/** The saved transfer's key, as `editKey` gives it for an unchanged form. */
export function savedEditKey({ from, to }: Transfer): string {
  return editKey({
    date: from.date,
    description: from.description,
    fromAmount: from.amount,
    toAmount: to.amount,
  })
}
