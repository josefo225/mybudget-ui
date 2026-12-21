import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { Currency } from '../currencies/types.ts'
import { hasBaseCurrency, rememberBaseCurrencySet } from './requireBaseCurrency.ts'
import type { Setting } from './types.ts'

/** The welcome page's data: the currencies to choose from (home if the choice is already made). */
export async function welcomeLoader({ request }: LoaderFunctionArgs) {
  const [settings, currencies] = await Promise.all([
    api.get<Setting[]>('/configuration', { signal: request.signal }),
    api.get<Currency[]>('/currencies', { signal: request.signal }),
  ])
  if (hasBaseCurrency(settings)) {
    rememberBaseCurrencySet()
    throw redirect('/')
  }
  return { currencies }
}

/** Saves the chosen base currency, then goes home. */
export async function welcomeAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const result = await runAction(() =>
    api.post<Setting>('/configuration', { name: 'baseCurrency', value: String(form.get('value') ?? '') }),
  )
  // Already set (e.g. from another tab): the goal is reached all the same.
  if (result.status === 'saved' || result.error.code === 'configuration.alreadySet') {
    rememberBaseCurrencySet()
    return redirect('/')
  }
  return result
}
