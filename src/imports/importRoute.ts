import { redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from 'react-router'
import type { Account } from '../accounts/types.ts'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { placeAll } from '../categories/tree.ts'
import type { CategoryNode } from '../categories/types.ts'
import { baseCurrencyCode } from '../configuration/requireBaseCurrency.ts'
import type { Setting } from '../configuration/types.ts'
import { importBody } from './importForm.ts'
import type { ImportPreview, ImportResult } from './types.ts'

/** The import page: the account (its currency decides whether a rate is asked) and the open categories. */
export async function importLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const [account, categories, settings] = await Promise.all([
    api.get<Account>(`/accounts/${encodeURIComponent(params.id ?? '')}`, { signal }),
    api.get<CategoryNode[]>('/categories', { query: { active: true }, signal }),
    api.get<Setting[]>('/configuration', { signal }),
  ])
  return { account, categories: placeAll(categories), baseCurrency: baseCurrencyCode(settings) }
}

/**
 * The import's two steps, picked by the form's `intent`: preview (sends the file; saves nothing)
 * and save (the confirmed rows, all or none; then the account's transactions say what was done).
 */
export async function importAction({ params, request }: ActionFunctionArgs) {
  const id = encodeURIComponent(params.id ?? '')
  const form = await request.formData()

  if (form.get('intent') === 'preview') {
    const upload = new FormData()
    upload.append('format', String(form.get('format') ?? ''))
    const file = form.get('file')
    if (file instanceof Blob) {
      upload.append('file', file)
    }
    return runAction(() => api.upload<ImportPreview>(`/accounts/${id}/imports/preview`, upload))
  }
  const result = await runAction(() => api.post<ImportResult>(`/accounts/${id}/imports`, importBody(form)))
  if (result.status === 'error') {
    return result
  }
  const { created, matched, skipped } = result.data
  return redirect(
    `/accounts/${id}/transactions?imported&created=${created}&matched=${matched}&skipped=${skipped}`,
  )
}
