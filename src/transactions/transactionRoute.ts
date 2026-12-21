import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { returnWith } from '../components/backTo.ts'
import { placeAll } from '../categories/tree.ts'
import type { CategoryNode } from '../categories/types.ts'
import { baseCurrencyCode } from '../configuration/requireBaseCurrency.ts'
import { amountDecimals } from '../configuration/settings.ts'
import type { Setting } from '../configuration/types.ts'
import type { Currency } from '../currencies/types.ts'
import { transactionFields } from './transactionForm.ts'
import type { Transaction } from './types.ts'

/**
 * The transaction page: the transaction with its exact numbers, the open categories to choose
 * from, the base currency (an exchange rate is asked only for another one) and the currencies
 * (the base currency's symbol, and which symbols are ambiguous).
 */
export async function transactionLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const [transaction, categories, settings, currencies] = await Promise.all([
    api.get<Transaction>(`/transactions/${encodeURIComponent(params.id ?? '')}`, { signal }),
    api.get<CategoryNode[]>('/categories', { query: { active: true }, signal }),
    api.get<Setting[]>('/configuration', { signal }),
    api.get<Currency[]>('/currencies', { signal }),
  ])
  return {
    transaction,
    categories: placeAll(categories),
    baseCurrency: baseCurrencyCode(settings),
    amountDecimals: amountDecimals(settings),
    currencies,
  }
}

/**
 * The transaction page's changes, picked by the form's `intent`: edit, change the status,
 * delete (then back to the list it was opened from). Updates send back the version the page loaded.
 */
export async function transactionAction({ params, request }: ActionFunctionArgs) {
  const path = `/transactions/${encodeURIComponent(params.id ?? '')}`
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')

  switch (text('intent')) {
    case 'edit':
      // Every field is sent: a missing optional one is cleared.
      return runAction(() =>
        api.put<Transaction>(path, { ...transactionFields(form), version: Number(text('version')) }),
      )
    case 'status':
      return runAction(() =>
        api.patch<Transaction>(`${path}/status`, {
          status: text('status'),
          version: Number(text('version')),
        }),
      )
    case 'delete': {
      const result = await runAction(() => api.delete(path))
      // Back to the list the page was opened from (its filters kept), which says it was deleted.
      return result.status === 'saved'
        ? redirect(returnWith(text('returnTo'), 'deleted', '/transactions'))
        : result
    }
    default:
      throw new Error(`Unknown intent ${text('intent')}`)
  }
}
