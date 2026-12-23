import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { placeAll } from '../categories/tree.ts'
import type { CategoryNode } from '../categories/types.ts'
import { returnWith } from '../components/backTo.ts'
import { ruleFields } from './recurringForm.ts'
import type { RecurringTransaction } from './types.ts'

/** The edit rule page: the rule with its exact amount, and the open categories to choose from. */
export async function ruleLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const [rule, categories] = await Promise.all([
    api.get<RecurringTransaction>(`/recurring-transactions/${encodeURIComponent(params.id ?? '')}`, {
      signal,
    }),
    api.get<CategoryNode[]>('/categories', { query: { active: true }, signal }),
  ])
  return { rule, categories: placeAll(categories) }
}

/**
 * The edit page's changes, picked by the form's `intent`: edit (all fields; then back to the
 * list it was opened from, which says so) or close / reopen (stays on the page). Updates send
 * back the version the page loaded.
 */
export async function ruleAction({ params, request }: ActionFunctionArgs) {
  const path = `/recurring-transactions/${encodeURIComponent(params.id ?? '')}`
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')

  switch (text('intent')) {
    case 'edit': {
      const result = await runAction(() =>
        api.put<RecurringTransaction>(path, { ...ruleFields(form), version: Number(text('version')) }),
      )
      return result.status === 'saved'
        ? redirect(returnWith(text('returnTo'), 'saved', '/recurring/rules'))
        : result
    }
    case 'setActive':
      return runAction(() =>
        api.patch<RecurringTransaction>(`${path}/active`, {
          active: text('active') === 'true',
          version: Number(text('version')),
        }),
      )
    default:
      throw new Error(`Unknown intent ${text('intent')}`)
  }
}
