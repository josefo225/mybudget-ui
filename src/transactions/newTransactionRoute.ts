import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import type { Account } from '../accounts/types.ts'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { runAction } from '../api/runAction.ts'
import { returnWith } from '../components/backTo.ts'
import { placeAll } from '../categories/tree.ts'
import type { CategoryNode } from '../categories/types.ts'
import { baseCurrencyCode } from '../configuration/requireBaseCurrency.ts'
import { amountDecimals } from '../configuration/settings.ts'
import type { Setting } from '../configuration/types.ts'
import { rememberDate, startDate } from './lastDate.ts'
import { transactionFields } from './transactionForm.ts'
import type { Transaction } from './types.ts'

/**
 * The new transaction page: the open accounts and categories to choose from, the base currency
 * (another currency needs an exchange rate), the account the link chose and the date to start on (the last one saved in this tab, or today). From
 * one account's transactions (`/accounts/:id/transactions/new`) the account is fixed instead:
 * only that one is loaded, and the form shows it without a choice.
 */
export async function newTransactionLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const fixedId = params.id
  const [accounts, categories, settings, fixedAccount] = await Promise.all([
    fixedId ? null : api.get<Page<Account>>('/accounts', { query: { active: true, size: 100 }, signal }),
    api.get<CategoryNode[]>('/categories', { query: { active: true }, signal }),
    api.get<Setting[]>('/configuration', { signal }),
    fixedId ? api.get<Account>(`/accounts/${encodeURIComponent(fixedId)}`, { signal }) : null,
  ])
  const choices = accounts?.content ?? []
  const asked = Number(new URL(request.url).searchParams.get('accountId'))
  const account = choices.find(({ id }) => id === asked)
  return {
    accounts: choices,
    fixedAccount,
    categories: placeAll(categories),
    baseCurrency: baseCurrencyCode(settings),
    amountDecimals: amountDecimals(settings),
    accountId: account?.id ?? null,
    today: startDate(),
  }
}

/**
 * Creates the transaction (once per user action: the form's idempotency key), then goes back to
 * the list the form was opened from (its filters kept), which says it was created.
 */
export async function newTransactionAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')
  const result = await runAction(() =>
    api.post<Transaction>(
      '/transactions',
      { accountId: Number(text('accountId')), status: text('status'), ...transactionFields(form) },
      { idempotencyKey: text('idempotencyKey') },
    ),
  )
  if (result.status !== 'saved') {
    return result
  }
  rememberDate(text('date'))
  return redirect(returnWith(text('returnTo'), 'created', '/transactions'))
}
