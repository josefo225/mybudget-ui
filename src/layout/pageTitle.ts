import { t } from '../i18n/t.ts'

/** The browser tab's title: the page, then the sections above it, then the app ("Savings · Accounts · mybudget"). */
export function pageTitle(...parts: string[]): string {
  return [...parts, t('app.name')].join(' · ')
}
