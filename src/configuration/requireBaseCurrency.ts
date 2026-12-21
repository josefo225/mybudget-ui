import { redirect, type MiddlewareFunction } from 'react-router'
import { api } from '../api/api.ts'
import { userManager } from '../auth/userManager.ts'
import type { Setting } from './types.ts'

/** Where a user without a base currency chooses it. */
export const WELCOME_PATH = '/welcome'

// Once set, the base currency can't change: no need to ask the backend again this session.
let baseCurrencySet = false

/** Remembers that the base currency is set (after the welcome page saved it). */
export function rememberBaseCurrencySet(): void {
  baseCurrencySet = true
}

// A new login may be another user: ask again.
userManager.events.addUserUnloaded(() => {
  baseCurrencySet = false
})

/** Whether the user's settings include the base currency. */
export function hasBaseCurrency(settings: Setting[]): boolean {
  return settings.some((setting) => setting.name === 'baseCurrency')
}

/** The user's base currency code (e.g. "CRC"), or null if it isn't set yet. */
export function baseCurrencyCode(settings: Setting[]): string | null {
  return settings.find((setting) => setting.name === 'baseCurrency')?.value ?? null
}

/**
 * Middleware for every page but the welcome page: a user who hasn't chosen a base currency yet
 * (signup not finished) chooses it first. Runs before the pages' loaders, so none of them asks
 * the backend for data that needs it.
 */
export const requireBaseCurrency: MiddlewareFunction = async ({ request }) => {
  if (baseCurrencySet) {
    return
  }
  const settings = await api.get<Setting[]>('/configuration', { signal: request.signal })
  if (!hasBaseCurrency(settings)) {
    throw redirect(WELCOME_PATH)
  }
  rememberBaseCurrencySet()
}
