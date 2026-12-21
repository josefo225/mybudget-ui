/** The settings the backend knows (docs/mybudget-api.md, Configuration). */
export type SettingName = 'baseCurrency' | 'amountDecimals' | 'rateDecimals'

/** One of the user's settings, as `GET /configuration` lists them. `value` is always text. */
export type Setting = {
  name: SettingName
  value: string
  description: string | null
  version: number
}
