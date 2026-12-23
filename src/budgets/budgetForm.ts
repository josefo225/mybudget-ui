import { plainDecimal } from '../money/decimalMask.ts'

/**
 * A budget form's values as the API reads them: each category line is a `categoryId` and an
 * `amount` field, in order (no category chosen is sent as null, for the API to refuse).
 */
export function budgetBody(form: FormData) {
  const amounts = form.getAll('amount').map((amount) => plainDecimal(String(amount)))
  return {
    name: String(form.get('name') ?? ''),
    period: String(form.get('period') ?? ''),
    categories: form.getAll('categoryId').map((id, index) => ({
      categoryId: id ? Number(id) : null,
      amount: amounts[index] ?? '',
    })),
  }
}
