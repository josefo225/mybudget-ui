/** The browser tab's title: the page, then the sections above it, then the app ("Savings · Accounts · mybudget"). */
export function pageTitle(...parts: string[]): string {
  return [...parts, 'mybudget'].join(' · ')
}
