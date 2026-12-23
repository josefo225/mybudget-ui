import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { CategoryNode } from '../categories/types.ts'
import { loadBudgetCurrencies } from './baseCurrency.ts'
import { budgetBody } from './budgetForm.ts'
import { categoryChoices } from './choices.ts'
import type { Budget } from './types.ts'

/**
 * The edit budget page: the budget with its exact amounts, and the categories it can plan (every
 * status, so a closed one in the budget keeps its path).
 */
export async function budgetEditLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const [budget, tree, money] = await Promise.all([
    api.get<Budget>(`/budgets/${encodeURIComponent(params.id ?? '')}`, { signal }),
    api.get<CategoryNode[]>('/categories', { signal }),
    loadBudgetCurrencies(signal),
  ])
  const budgeted = budget.categories.map(({ category }) => category.id)
  return { budget, choices: categoryChoices(tree, budgeted), ...money }
}

/**
 * The edit page's changes, picked by the form's `intent`: edit (the whole category list replaces
 * the saved one; then back to the budget, which says so) or close / reopen (stays on the page).
 * Updates send back the version the page loaded.
 */
export async function budgetEditAction({ params, request }: ActionFunctionArgs) {
  const id = encodeURIComponent(params.id ?? '')
  const path = `/budgets/${id}`
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')

  switch (text('intent')) {
    case 'edit': {
      const result = await runAction(() =>
        api.put<Budget>(path, { ...budgetBody(form), version: Number(text('version')) }),
      )
      // `?saved`: the budget's page says the changes were saved.
      return result.status === 'saved' ? redirect(`${path}?saved`) : result
    }
    case 'setActive':
      return runAction(() =>
        api.patch<Budget>(`${path}/active`, {
          active: text('active') === 'true',
          version: Number(text('version')),
        }),
      )
    default:
      throw new Error(`Unknown intent ${text('intent')}`)
  }
}
