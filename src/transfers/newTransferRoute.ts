import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import type { Account } from '../accounts/types.ts'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { runAction } from '../api/runAction.ts'
import { returnWith } from '../components/backTo.ts'
import { rememberDate, startDate } from '../transactions/lastDate.ts'
import { transferAmounts } from './transferForm.ts'
import type { Transfer } from './types.ts'

/**
 * The new transfer page: the open accounts to choose from, the account the link chose as the
 * source and the date to start on (the last one saved in this tab, or today).
 */
export async function newTransferLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const accounts = await api.get<Page<Account>>('/accounts', { query: { active: true, size: 100 }, signal })
  const asked = Number(new URL(request.url).searchParams.get('fromAccountId'))
  const from = accounts.content.find(({ id }) => id === asked)
  return {
    accounts: accounts.content,
    fromAccountId: from?.id ?? null,
    today: startDate(),
  }
}

/**
 * Creates the transfer (once per user action: the form's idempotency key), then goes back to the
 * list the form was opened from (its filters kept), which says it was created.
 */
export async function newTransferAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')
  const result = await runAction(() =>
    api.post<Transfer>(
      '/transfers',
      {
        fromAccountId: Number(text('fromAccountId')),
        toAccountId: Number(text('toAccountId')),
        date: text('date'),
        description: text('description'),
        ...transferAmounts(form),
        status: text('status'),
      },
      { idempotencyKey: text('idempotencyKey') },
    ),
  )
  if (result.status !== 'saved') {
    return result
  }
  rememberDate(text('date'))
  return redirect(returnWith(text('returnTo'), 'transferCreated', '/transactions'))
}
