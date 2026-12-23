import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router'
import type { ApiError } from '../api/ApiError.ts'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { runAction } from '../api/runAction.ts'
import { baseCurrencyCode } from '../configuration/requireBaseCurrency.ts'
import { amountDecimals } from '../configuration/settings.ts'
import type { Setting } from '../configuration/types.ts'
import { plainDecimal } from '../money/decimalMask.ts'
import { todayIso } from '../money/format.ts'
import type { Transaction } from '../transactions/types.ts'
import type { RecurringTransaction } from './types.ts'

/** The day the due list goes up to: the URL's `until`, or today. Call it outside rendering. */
export function dueUntil(params: URLSearchParams): string {
  return params.get('until') || todayIso()
}

/**
 * The due page: the open rules whose next date is up to `until` (today by default), soonest
 * first; and the base currency (another currency needs an exchange rate to save).
 */
export async function dueLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const search = new URL(request.url).searchParams
  const until = dueUntil(search)
  const [rules, settings] = await Promise.all([
    api.get<Page<RecurringTransaction>>('/recurring-transactions', {
      query: { active: true, dueUntil: until, page: search.get('page') },
      signal,
    }),
    api.get<Setting[]>('/configuration', { signal }),
  ])
  return { rules, until, baseCurrency: baseCurrencyCode(settings), amountDecimals: amountDecimals(settings) }
}

/** What saving or skipping a rule's date returns to the page: what happened, and to which rule. */
export type DueResult =
  | { status: 'saved'; intent: 'save'; ruleId: number; transaction: Transaction }
  | { status: 'saved'; intent: 'skip'; ruleId: number; description: string; date: string }
  | { status: 'error'; ruleId: number; error: ApiError }

/**
 * Saves the rule's next date as a planned transaction (once per user action: the card's
 * idempotency key; an empty amount uses the rule's) or skips it. Both move the rule on, so the
 * page reloads; the result says what happened, for the message.
 */
export async function dueAction({ request }: ActionFunctionArgs): Promise<DueResult> {
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')
  const ruleId = Number(text('ruleId'))
  const path = `/recurring-transactions/${ruleId}`
  const version = Number(text('version'))

  if (text('intent') === 'skip') {
    const result = await runAction(() => api.post<RecurringTransaction>(`${path}/skip`, { version }))
    return result.status === 'saved'
      ? { status: 'saved', intent: 'skip', ruleId, description: text('description'), date: text('date') }
      : { ...result, ruleId }
  }
  const result = await runAction(() =>
    api.post<Transaction>(
      `${path}/transactions`,
      {
        amount: plainDecimal(text('amount')) || undefined,
        exchangeRate: plainDecimal(text('exchangeRate')) || undefined,
        version,
      },
      { idempotencyKey: text('idempotencyKey') },
    ),
  )
  return result.status === 'saved'
    ? { status: 'saved', intent: 'save', ruleId, transaction: result.data }
    : { ...result, ruleId }
}
