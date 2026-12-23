import type { Currency } from '../currencies/types.ts'
import { plainDecimal } from '../money/decimalMask.ts'
import type { Flow } from '../money/types.ts'

/**
 * A category line as the form starts it: the saved category id, type, currency, amount, rate and
 * base amount ("" for a new line, in the base currency).
 */
export type BudgetLine = {
  categoryId: string
  type: Flow
  currencyCode: string
  amount: string
  exchangeRate: string
  baseAmount: string
}

/** A new line: money out, in the base currency, nothing chosen yet. */
export function newLine(base: Currency): BudgetLine {
  return {
    categoryId: '',
    type: 'OUTFLOW',
    currencyCode: base.code,
    amount: '',
    exchangeRate: '',
    baseAmount: '',
  }
}

/**
 * A budget form's values as the API reads them: each category line is a `categoryId`, a `type`, a
 * `currencyCode`, an `amount` and an `exchangeRate` field, in order (no category chosen is sent as
 * null, for the API to refuse). An empty rate (a line in the base currency) is not sent.
 */
export function budgetBody(form: FormData) {
  const amounts = form.getAll('amount').map((amount) => plainDecimal(String(amount)))
  const types = form.getAll('type').map(String)
  const codes = form.getAll('currencyCode').map(String)
  const rates = form.getAll('exchangeRate').map((rate) => plainDecimal(String(rate)))
  return {
    name: String(form.get('name') ?? ''),
    period: String(form.get('period') ?? ''),
    categories: form.getAll('categoryId').map((id, index) => ({
      categoryId: id ? Number(id) : null,
      type: types[index] ?? '',
      currencyCode: codes[index] ?? '',
      amount: amounts[index] ?? '',
      ...(rates[index] ? { exchangeRate: rates[index] } : {}),
    })),
  }
}
