// The browser's time zone: the API's timestamps are UTC. The parts are put in the owner's order.
const formatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** An API timestamp (ISO, UTC) as the user reads it, in their own time zone: dd/mm/yy HH:mm. */
export function formatDateTime(isoDate: string): string {
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(isoDate)).map(({ type, value }) => [type, value]),
  )
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`
}
