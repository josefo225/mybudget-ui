import type { Setting } from './types.ts'

/** The backend's default when `amountDecimals` isn't set (docs/mybudget-api.md, Configuration). */
const DEFAULT_AMOUNT_DECIMALS = 4

/** How many decimals amounts are shown with: the user's `amountDecimals` setting ("0" to "4"). */
export function amountDecimals(settings: Setting[]): number {
  const value = settings.find((setting) => setting.name === 'amountDecimals')?.value
  return value !== undefined && /^[0-4]$/.test(value) ? Number(value) : DEFAULT_AMOUNT_DECIMALS
}
