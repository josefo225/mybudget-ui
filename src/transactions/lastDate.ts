import { todayIso } from '../money/format.ts'

/** Where the last date saved is kept: per browser tab, gone when the tab closes. */
const KEY = 'mybudget.lastDate'

/** A date as the API writes it. */
const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Remembers the date of a transaction or transfer just created, for the next new one. */
export function rememberDate(date: string): void {
  if (DATE.test(date)) {
    sessionStorage.setItem(KEY, date)
  }
}

/**
 * The date a new transaction or transfer starts on: the last one created in this browser tab
 * (entering several from the same statement), or today.
 */
export function startDate(): string {
  const saved = sessionStorage.getItem(KEY)
  return saved !== null && DATE.test(saved) ? saved : todayIso()
}
