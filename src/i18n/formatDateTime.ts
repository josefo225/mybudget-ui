// The browser's language and time zone: the API's dates are UTC.
const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

/** An API date (ISO, UTC) as the user reads it, in their own time zone. */
export function formatDateTime(isoDate: string): string {
  return formatter.format(new Date(isoDate))
}
