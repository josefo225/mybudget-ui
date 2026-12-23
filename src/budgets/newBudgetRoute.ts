import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { CategoryNode } from '../categories/types.ts'
import { loadBaseCurrency } from './baseCurrency.ts'
import { budgetBody } from './budgetForm.ts'
import { categoryChoices } from './choices.ts'
import type { Budget } from './types.ts'

/** The new budget page: the open categories to plan, and the base currency the amounts are in. */
export async function newBudgetLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const [tree, base] = await Promise.all([
    api.get<CategoryNode[]>('/categories', { query: { active: true }, signal }),
    loadBaseCurrency(signal),
  ])
  return { choices: categoryChoices(tree), base }
}

/** Creates the budget, then opens its page; errors go back to the form. */
export async function newBudgetAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const result = await runAction(() => api.post<Budget>('/budgets', budgetBody(form)))
  // `?created`: the budget's page says it was created.
  return result.status === 'saved' ? redirect(`/budgets/${result.data.id}?created`) : result
}
