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

/** The amounts as a text key, to tell whether the form differs from the saved transfer. */
export function amountsKey(amounts: ReturnType<typeof transferAmounts>): string {
  return JSON.stringify([amounts.fromAmount, amounts.toAmount])
}

/** The saved transfer's key, as `amountsKey` gives it for an unchanged form. */
export function savedAmountsKey(transfer: Transfer): string {
  return amountsKey({ fromAmount: transfer.from.amount, toAmount: transfer.to.amount })
}
