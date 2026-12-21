import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { runAction } from '../api/runAction.ts'
import { baseCurrencyCode } from '../configuration/requireBaseCurrency.ts'
import { amountDecimals } from '../configuration/settings.ts'
import type { Setting } from '../configuration/types.ts'
import type { Currency } from '../currencies/types.ts'
import { plainDecimal } from '../money/decimalMask.ts'
import { todayIso } from '../money/format.ts'
import type { Transaction } from '../transactions/types.ts'
import type { Account } from './types.ts'

/**
 * The account page: the account (balance without planned transactions, as the list shows by
 * default), its initial balance if it has one, the base currency (an initial balance in another
 * currency needs an exchange rate) and the currencies (which symbols are ambiguous).
 */
export async function accountLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const id = params.id ?? ''
  const [account, initial, settings, currencies] = await Promise.all([
    api.get<Account>(`/accounts/${encodeURIComponent(id)}`, { query: { includeProjected: false }, signal }),
    api.get<Page<Transaction>>('/transactions', {
      // The list leaves initial balances out unless asked, with the account.
      query: { accountId: id, status: 'INITIAL', includeInitial: true, size: 1 },
      signal,
    }),
    api.get<Setting[]>('/configuration', { signal }),
    api.get<Currency[]>('/currencies', { signal }),
  ])
  return {
    account,
    initialBalance: initial.content.at(0) ?? null,
    baseCurrency: baseCurrencyCode(settings),
    amountDecimals: amountDecimals(settings),
    currencies,
    today: todayIso(),
  }
}

/**
 * The account page's changes, picked by the form's `intent`: edit the details, close / reopen,
 * set the initial balance. Updates send back the version the page loaded.
 */
export async function accountAction({ params, request }: ActionFunctionArgs) {
  const id = params.id ?? ''
  const path = `/accounts/${encodeURIComponent(id)}`
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')

  switch (text('intent')) {
    case 'edit':
      return runAction(() =>
        api.put<Account>(path, {
          name: text('name'),
          accountType: text('accountType'),
          bank: text('bank'),
          version: Number(text('version')),
        }),
      )
    case 'setActive':
      return runAction(() =>
        api.patch<Account>(`${path}/active`, {
          active: text('active') === 'true',
          version: Number(text('version')),
        }),
      )
    case 'initialBalance':
      return runAction(() =>
        api.post<Transaction>(
          '/transactions',
          {
            accountId: Number(id),
            date: text('date'),
            description: text('description'),
            type: text('type'),
            // Money stays a string, as typed, without the thousands separators the inputs show.
            amount: plainDecimal(text('amount')),
            // Only in another currency than the base one; left out otherwise (the backend uses 1).
            exchangeRate: plainDecimal(text('exchangeRate')) || undefined,
            status: 'INITIAL',
          },
          // Made once when the form was shown: a retry never creates a second initial balance.
          { idempotencyKey: text('idempotencyKey') },
        ),
      )
    default:
      throw new Error(`Unknown intent ${text('intent')}`)
  }
}
