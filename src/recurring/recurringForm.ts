import { plainDecimal } from '../money/decimalMask.ts'
import type { RecurringTransaction } from './types.ts'

/**
 * A rule form's values as the API reads them (the fields create and edit share). The amount
 * stays a string without the separators the input shows; no category or end date is sent as
 * null (an edit clears them).
 */
export function ruleFields(form: FormData) {
  const text = (name: string) => String(form.get(name) ?? '')
  const categoryId = text('categoryId')
  return {
    description: text('description'),
    type: text('type'),
    amount: plainDecimal(text('amount')),
    categoryId: categoryId ? Number(categoryId) : null,
    frequency: text('frequency'),
    startDate: text('startDate'),
    endDate: text('endDate') || null,
  }
}

/** The fields as a text key, to tell whether the form differs from the saved rule. */
export function ruleKey(fields: ReturnType<typeof ruleFields>): string {
  return JSON.stringify(Object.values(fields))
}

/** The saved rule's key, as `ruleKey` gives it for an unchanged form. */
export function savedRuleKey(rule: RecurringTransaction): string {
  return ruleKey({
    description: rule.description,
    type: rule.type,
    amount: rule.amount,
    categoryId: rule.category?.id ?? null,
    frequency: rule.frequency,
    startDate: rule.startDate,
    endDate: rule.endDate,
  })
}
