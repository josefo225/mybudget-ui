import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { returnWith } from '../components/backTo.ts'
import type { Currency } from '../currencies/types.ts'
import type { Transaction } from '../transactions/types.ts'
import { transferAmounts } from './transferForm.ts'
import type { Transfer } from './types.ts'

/**
 * The transfer page (`{id}` is either side's transaction): both sides with their exact amounts,
 * and the currencies (to tell which symbols need their code).
 */
export async function transferLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const [transfer, currencies] = await Promise.all([
    api.get<Transfer>(`/transfers/${encodeURIComponent(params.id ?? '')}`, { signal }),
    api.get<Currency[]>('/currencies', { signal }),
  ])
  return { transfer, currencies }
}

/**
 * The transfer page's changes, picked by the form's `intent`: edit the amounts (with both sides'
 * versions), change one side's status, delete both sides (then back to the list it came from).
 */
export async function transferAction({ params, request }: ActionFunctionArgs) {
  const path = `/transfers/${encodeURIComponent(params.id ?? '')}`
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')

  switch (text('intent')) {
    case 'edit':
      return runAction(() =>
        api.put<Transfer>(path, {
          ...transferAmounts(form),
          fromVersion: Number(text('fromVersion')),
          toVersion: Number(text('toVersion')),
        }),
      )
    case 'status':
      // Each side's status changes on its own.
      return runAction(() =>
        api.patch<Transaction>(`/transactions/${encodeURIComponent(text('transactionId'))}/status`, {
          status: text('status'),
          version: Number(text('version')),
        }),
      )
    case 'delete': {
      const result = await runAction(() => api.delete(path))
      return result.status === 'saved'
        ? redirect(returnWith(text('returnTo'), 'transferDeleted', '/transactions'))
        : result
    }
    default:
      throw new Error(`Unknown intent ${text('intent')}`)
  }
}
