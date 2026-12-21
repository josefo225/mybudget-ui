import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { Currency } from '../currencies/types.ts'
import type { Account } from './types.ts'

/** The new account page: the currencies to choose from. */
export async function newAccountLoader({ request }: LoaderFunctionArgs) {
  return { currencies: await api.get<Currency[]>('/currencies', { signal: request.signal }) }
}

/** Creates the account, then opens its page; errors go back to the form. */
export async function newAccountAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')
  const result = await runAction(() =>
    api.post<Account>('/accounts', {
      name: text('name'),
      currencyCode: text('currencyCode'),
      accountType: text('accountType'),
      // A blank bank is saved as null by the backend.
      bank: text('bank'),
    }),
  )
  // `?created`: the account's page says it was created.
  return result.status === 'saved' ? redirect(`/accounts/${result.data.id}?created`) : result
}
