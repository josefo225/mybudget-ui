import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import type { Account } from '../accounts/types.ts'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { runAction } from '../api/runAction.ts'
import { placeAll } from '../categories/tree.ts'
import type { CategoryNode } from '../categories/types.ts'
import { returnWith } from '../components/backTo.ts'
import { todayIso } from '../money/format.ts'
import { ruleFields } from './recurringForm.ts'
import type { RecurringTransaction } from './types.ts'

/** The new rule page: the open accounts and categories to choose from, and today to start on. */
export async function newRuleLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const [accounts, categories] = await Promise.all([
    api.get<Page<Account>>('/accounts', { query: { active: true, size: 100 }, signal }),
    api.get<CategoryNode[]>('/categories', { query: { active: true }, signal }),
  ])
  return { accounts: accounts.content, categories: placeAll(categories), today: todayIso() }
}

/** Creates the rule, then goes back to the list it was opened from, which says so. */
export async function newRuleAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')
  const result = await runAction(() =>
    api.post<RecurringTransaction>('/recurring-transactions', {
      accountId: Number(text('accountId')),
      ...ruleFields(form),
    }),
  )
  return result.status === 'saved'
    ? redirect(returnWith(text('returnTo'), 'created', '/recurring/rules'))
    : result
}
