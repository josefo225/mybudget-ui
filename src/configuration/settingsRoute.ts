import type { ActionFunctionArgs, LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { Currency } from '../currencies/types.ts'
import type { Setting } from './types.ts'

/** The settings page: the user's stored settings and the currencies (to name the base one). */
export async function settingsLoader({ request }: LoaderFunctionArgs) {
  const { signal } = request
  const [settings, currencies] = await Promise.all([
    api.get<Setting[]>('/configuration', { signal }),
    api.get<Currency[]>('/currencies', { signal }),
  ])
  return { settings, currencies }
}

/**
 * Saves one setting: created (`POST`) the first time, changed (`PUT` with its version) once it is
 * stored. The form sends `version` only for a stored setting.
 */
export async function settingsAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')
  const name = text('name')
  const value = text('value')
  const description = text('description')
  return form.has('version')
    ? runAction(() =>
        api.put<Setting>(`/configuration/${encodeURIComponent(name)}`, {
          value,
          description,
          version: Number(text('version')),
        }),
      )
    : runAction(() => api.post<Setting>('/configuration', { name, value, description }))
}
